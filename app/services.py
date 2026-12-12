
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy.orm import Session

from .models import Account, Transaction, LedgerEntry


def get_cash_account(db: Session):
    cash = db.query(Account).filter(
        Account.account_number == "LL-CASH"
    ).first()

    if not cash:
        cash = Account(
            account_number="LL-CASH",
            account_holder="LedgerLock Cash Account",
            account_type="CURRENT",
            balance=Decimal("0.00"),
            is_active=True
        )
        db.add(cash)
        db.flush()

    return cash


def create_transaction(
    db: Session,
    transaction_type: str,
    description: str | None = None
):
    transaction = Transaction(
        transaction_type=transaction_type,
        description=description,
        status="COMPLETED"
    )
    db.add(transaction)
    db.flush()
    return transaction


def deposit_money(
    db: Session,
    account_id: int,
    amount: Decimal,
    description: str | None = None
):
    if amount <= 0:
        raise HTTPException(400, "Amount must be positive")

    try:
        account = db.query(Account).filter(
            Account.id == account_id
        ).with_for_update().first()

        if not account:
            raise HTTPException(404, "Account not found")

        if not account.is_active:
            raise HTTPException(400, "Account is inactive")

        cash = get_cash_account(db)

        transaction = create_transaction(
            db, "DEPOSIT", description
        )

        account.balance += amount
        cash.balance += amount

        db.add_all([
            LedgerEntry(
                transaction_id=transaction.id,
                account_id=cash.id,
                entry_type="DEBIT",
                amount=amount
            ),
            LedgerEntry(
                transaction_id=transaction.id,
                account_id=account.id,
                entry_type="CREDIT",
                amount=amount
            )
        ])

        db.commit()
        db.refresh(transaction)
        return transaction

    except Exception:
        db.rollback()
        raise


def withdraw_money(
    db: Session,
    account_id: int,
    amount: Decimal,
    description: str | None = None
):
    if amount <= 0:
        raise HTTPException(400, "Amount must be positive")

    try:
        account = db.query(Account).filter(
            Account.id == account_id
        ).with_for_update().first()

        if not account:
            raise HTTPException(404, "Account not found")

        if not account.is_active:
            raise HTTPException(400, "Account is inactive")

        cash = get_cash_account(db)

        if account.balance < amount:
            raise HTTPException(400, "Insufficient account balance")

        if cash.balance < amount:
            raise HTTPException(400, "Insufficient bank cash balance")

        transaction = create_transaction(
            db, "WITHDRAWAL", description
        )

        account.balance -= amount
        cash.balance -= amount

        db.add_all([
            LedgerEntry(
                transaction_id=transaction.id,
                account_id=account.id,
                entry_type="DEBIT",
                amount=amount
            ),
            LedgerEntry(
                transaction_id=transaction.id,
                account_id=cash.id,
                entry_type="CREDIT",
                amount=amount
            )
        ])

        db.commit()
        db.refresh(transaction)
        return transaction

    except Exception:
        db.rollback()
        raise


def transfer_money(
    db: Session,
    sender_account_id: int,
    receiver_account_id: int,
    amount: Decimal,
    description: str | None = None
):
    if amount <= 0:
        raise HTTPException(400, "Amount must be positive")

    if sender_account_id == receiver_account_id:
        raise HTTPException(400, "Cannot transfer to the same account")

    try:
        accounts = db.query(Account).filter(
            Account.id.in_([
                sender_account_id,
                receiver_account_id
            ])
        ).order_by(Account.id).with_for_update().all()

        account_map = {account.id: account for account in accounts}

        sender = account_map.get(sender_account_id)
        receiver = account_map.get(receiver_account_id)

        if not sender or not receiver:
            raise HTTPException(404, "Account not found")

        if not sender.is_active or not receiver.is_active:
            raise HTTPException(400, "Account is inactive")

        if sender.balance < amount:
            raise HTTPException(400, "Insufficient balance")

        transaction = create_transaction(
            db, "TRANSFER", description
        )

        sender.balance -= amount
        receiver.balance += amount

        db.add_all([
            LedgerEntry(
                transaction_id=transaction.id,
                account_id=sender.id,
                entry_type="DEBIT",
                amount=amount
            ),
            LedgerEntry(
                transaction_id=transaction.id,
                account_id=receiver.id,
                entry_type="CREDIT",
                amount=amount
            )
        ])

        db.commit()
        db.refresh(transaction)
        return transaction

    except Exception:
        db.rollback()
        raise
