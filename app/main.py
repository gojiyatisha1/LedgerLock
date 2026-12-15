
import os
from datetime import datetime, timedelta, timezone

import jwt
from jwt.exceptions import InvalidTokenError
from pwdlib import PasswordHash

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from .database import engine, SessionLocal
from .models import Base, User, Account, Transaction, LedgerEntry
from .schemas import (
    AccountCreate,
    AccountResponse,
    DepositRequest,
    WithdrawalRequest,
    TransferRequest,
    TransactionResponse,
    UserSignup,
    UserLogin,
    TokenResponse,
)
from .services import deposit_money, withdraw_money, transfer_money


app = FastAPI(
    title="LedgerLock API",
    description="Double Entry Banking Management System",
    version="1.0.0"
)

# AUTH CONFIGURATION
password_hash = PasswordHash.recommended()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/login")

SECRET_KEY = os.getenv("JWT_SECRET")
if not SECRET_KEY:
    raise RuntimeError("JWT_SECRET environment variable is missing")

ALGORITHM = "HS256"

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://ledger-lock-mauve.vercel.app",
        "https://ledger-lock-prb75j1bv-tisa13.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# CREATE TABLES (does not delete existing tables)
Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# JWT TOKEN
def create_access_token(user_id: int):
    payload = {
        "sub": str(user_id),
        "exp": datetime.now(timezone.utc) + timedelta(minutes=60),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


# AUTHENTICATE USER
def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
):
    credentials_error = HTTPException(
        status_code=401,
        detail="Invalid or expired login. Please login again.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = int(payload.get("sub"))
    except (InvalidTokenError, TypeError, ValueError):
        raise credentials_error

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise credentials_error

    return user


# SIGNUP
@app.post("/signup", response_model=TokenResponse, status_code=201)
def signup(data: UserSignup, db: Session = Depends(get_db)):
    email = data.email.strip().lower()

    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="Email already registered")

    user = User(
        name=data.name.strip(),
        email=email,
        password_hash=password_hash.hash(data.password),
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Email already registered")

    return {
        "access_token": create_access_token(user.id),
        "user": user,
    }


# LOGIN
@app.post("/login", response_model=TokenResponse)
def login(data: UserLogin, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()

    if not user or not password_hash.verify(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return {
        "access_token": create_access_token(user.id),
        "user": user,
    }


# HOME
@app.get("/")
def home():
    return {
        "message": "Welcome to LedgerLock API",
        "status": "Running",
    }


# CREATE ACCOUNT
@app.post("/accounts", response_model=AccountResponse, status_code=201)
def create_account(
    account: AccountCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    new_account = Account(
        user_id=current_user.id,
        account_number=account.account_number,
        account_holder=account.account_holder,
        account_type=account.account_type,
    )

    db.add(new_account)

    try:
        db.commit()
        db.refresh(new_account)
        return new_account
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Account number already exists")


# GET MY ACCOUNTS
@app.get("/accounts")
def get_accounts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return db.query(Account).filter(
        Account.user_id == current_user.id,
        Account.account_number != "LL-CASH",
    ).all()


# GET MY ACCOUNT
@app.get("/accounts/{account_id}", response_model=AccountResponse)
def get_account(
    account_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = db.query(Account).filter(
        Account.id == account_id,
        Account.user_id == current_user.id,
        Account.account_number != "LL-CASH",
    ).first()

    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    return account


# MY TRANSACTION HISTORY
@app.get("/accounts/{account_id}/transactions")
def get_account_transactions(
    account_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = db.query(Account).filter(
        Account.id == account_id,
        Account.user_id == current_user.id,
        Account.account_number != "LL-CASH",
    ).first()

    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    records = (
        db.query(Transaction, LedgerEntry)
        .join(LedgerEntry, LedgerEntry.transaction_id == Transaction.id)
        .filter(
            LedgerEntry.account_id == account_id,
            Transaction.status == "COMPLETED",
        )
        .order_by(Transaction.created_at.desc(), Transaction.id.desc())
        .all()
    )

    return [
        {
            "id": transaction.id,
            "transaction_reference": str(transaction.transaction_reference),
            "transaction_type": transaction.transaction_type,
            "description": transaction.description,
            "status": transaction.status,
            "created_at": transaction.created_at.isoformat() if transaction.created_at else None,
            "amount": float(
                entry.amount if entry.entry_type == "CREDIT" else -entry.amount
            ),
        }
        for transaction, entry in records
    ]


# DEPOSIT
@app.post("/transactions/deposit", response_model=TransactionResponse, status_code=201)
def deposit(
    request: DepositRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not password_hash.verify(request.password, current_user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect transaction password")

    account = db.query(Account).filter(
        Account.id == request.account_id,
        Account.user_id == current_user.id,
        Account.account_number != "LL-CASH",
    ).first()

    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    return deposit_money(
        db, request.account_id, request.amount, request.description
    )


# WITHDRAW
@app.post("/transactions/withdraw", response_model=TransactionResponse, status_code=201)
def withdraw(
    request: WithdrawalRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not password_hash.verify(request.password, current_user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect transaction password")

    account = db.query(Account).filter(
        Account.id == request.account_id,
        Account.user_id == current_user.id,
        Account.account_number != "LL-CASH",
    ).first()

    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    return withdraw_money(
        db, request.account_id, request.amount, request.description
    )


# TRANSFER
@app.post("/transactions/transfer", response_model=TransactionResponse, status_code=201)
def transfer(
    request: TransferRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not password_hash.verify(request.password, current_user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect transaction password")

    accounts = db.query(Account).filter(
        Account.id.in_([
            request.sender_account_id,
            request.receiver_account_id,
        ]),
        Account.user_id == current_user.id,
        Account.account_number != "LL-CASH",
    ).all()

    if len(accounts) != 2 or request.sender_account_id == request.receiver_account_id:
        raise HTTPException(status_code=404, detail="One or both accounts not found")

    return transfer_money(
        db,
        request.sender_account_id,
        request.receiver_account_id,
        request.amount,
        request.description,
    )
