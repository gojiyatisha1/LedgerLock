from uuid import UUID
from pydantic import BaseModel, Field


class AccountCreate(BaseModel):
    account_number: str = Field(
        min_length=5,
        max_length=20
    )

    account_holder: str = Field(
        min_length=2,
        max_length=100
    )

    account_type: str = Field(
        pattern="^(SAVINGS|CURRENT)$"
    )


class AccountResponse(BaseModel):
    id: int
    account_number: str
    account_holder: str
    account_type: str
    balance: float
    is_active: bool

    model_config = {"from_attributes": True}

from decimal import Decimal


class DepositRequest(BaseModel):
    account_id: int
    amount: Decimal = Field(gt=0, max_digits=15, decimal_places=2)
    description: str | None = None


class WithdrawalRequest(BaseModel):
    account_id: int
    amount: Decimal = Field(gt=0, max_digits=15, decimal_places=2)
    description: str | None = None


class TransferRequest(BaseModel):
    sender_account_id: int
    receiver_account_id: int
    amount: Decimal = Field(gt=0, max_digits=15, decimal_places=2)
    description: str | None = None


class TransactionResponse(BaseModel):
    id: int
    transaction_reference: UUID
    transaction_type: str
    description: str | None
    status: str
    model_config = {"from_attributes": True}