
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from .database import engine, SessionLocal
from .models import Base, Account, Transaction, LedgerEntry
from .schemas import (
    AccountCreate,
    AccountResponse,
    DepositRequest,
    WithdrawalRequest,
    TransferRequest,
    TransactionResponse
)
from .services import (
    deposit_money,
    withdraw_money,
    transfer_money
)

app = FastAPI(
    title="LedgerLock API",
    description="Double Entry Banking Management System",
    version="1.0.0"
)

# CORS CONFIGURATION
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://ledger-lock-mauve.vercel.app",
        "https://ledger-lock-prb75j1bv-tisa13.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# CREATE DATABASE TABLES
Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/")
def home():
    return {
        "message": "Welcome to LedgerLock API",
        "status": "Running"
    }


# CREATE ACCOUNT
@app.post("/accounts", response_model=AccountResponse, status_code=201)
def create_account(
    account: AccountCreate,
    db: Session = Depends(get_db)
):
    new_account = Account(
        account_number=account.account_number,
        account_holder=account.account_holder,
        account_type=account.account_type
    )

    db.add(new_account)

    try:
        db.commit()
        db.refresh(new_account)
        return new_account

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Account number already exists"
        )


# GET ALL ACCOUNTS
@app.get("/accounts")
def get_accounts(db: Session = Depends(get_db)):
    return db.query(Account).filter(
        Account.account_number != "LL-CASH"
    ).all()


# GET SINGLE ACCOUNT
@app.get("/accounts/{account_id}", response_model=AccountResponse)
def get_account(
    account_id: int,
    db: Session = Depends(get_db)
):
    account = db.query(Account).filter(
        Account.id == account_id,
        Account.account_number != "LL-CASH"
    ).first()

    if not account:
        raise HTTPException(
            status_code=404,
            detail="Account not found"
        )

    return account


# TRANSACTION HISTORY
@app.get("/accounts/{account_id}/transactions")
def get_account_transactions(
    account_id: int,
    db: Session = Depends(get_db)
):
    account = db.query(Account).filter(
        Account.id == account_id,
        Account.account_number != "LL-CASH"
    ).first()

    if not account:
        raise HTTPException(
            status_code=404,
            detail="Account not found"
        )

    records = (
        db.query(Transaction, LedgerEntry)
        .join(
            LedgerEntry,
            LedgerEntry.transaction_id == Transaction.id
        )
        .filter(
            LedgerEntry.account_id == account_id,
            Transaction.status == "COMPLETED"
        )
        .order_by(
            Transaction.created_at.desc(),
            Transaction.id.desc()
        )
        .all()
    )

    return [
        {
            "id": transaction.id,
            "transaction_reference": str(
                transaction.transaction_reference
            ),
            "transaction_type": transaction.transaction_type,
            "description": transaction.description,
            "status": transaction.status,
            "created_at": (
                transaction.created_at.isoformat()
                if transaction.created_at else None
            ),
            "amount": float(
                ledger_entry.amount
                if ledger_entry.entry_type == "CREDIT"
                else -ledger_entry.amount
            )
        }
        for transaction, ledger_entry in records
    ]


# DEPOSIT
@app.post(
    "/transactions/deposit",
    response_model=TransactionResponse,
    status_code=201
)
def deposit(
    request: DepositRequest,
    db: Session = Depends(get_db)
):
    return deposit_money(
        db,
        request.account_id,
        request.amount,
        request.description
    )


# WITHDRAWAL
@app.post(
    "/transactions/withdraw",
    response_model=TransactionResponse,
    status_code=201
)
def withdraw(
    request: WithdrawalRequest,
    db: Session = Depends(get_db)
):
    return withdraw_money(
        db,
        request.account_id,
        request.amount,
        request.description
    )


# TRANSFER
@app.post(
    "/transactions/transfer",
    response_model=TransactionResponse,
    status_code=201
)
def transfer(
    request: TransferRequest,
    db: Session = Depends(get_db)
):
    return transfer_money(
        db,
        request.sender_account_id,
        request.receiver_account_id,
        request.amount,
        request.description
    )
