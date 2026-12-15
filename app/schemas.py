
from uuid import UUID
from decimal import Decimal

from pydantic import BaseModel, Field


class AccountCreate(BaseModel):
    account_number: str = Field(min_length=5, max_length=20)
    account_holder: str = Field(min_length=2, max_length=100)
    account_type: str = Field(pattern="^(SAVINGS|CURRENT)$")


class AccountResponse(BaseModel):
    id: int
    account_number: str
    account_holder: str
    account_type: str
    balance: float
    is_active: bool

    model_config = {"from_attributes": True}


# TRANSACTION REQUESTS

class DepositRequest(BaseModel):
    account_id: int
    amount: Decimal = Field(gt=0, max_digits=15, decimal_places=2)
    password: str = Field(min_length=1, max_length=128)
    description: str | None = None


class WithdrawalRequest(BaseModel):
    account_id: int
    amount: Decimal = Field(gt=0, max_digits=15, decimal_places=2)
    password: str = Field(min_length=1, max_length=128)
    description: str | None = None


class TransferRequest(BaseModel):
    sender_account_id: int
    receiver_account_id: int
    amount: Decimal = Field(gt=0, max_digits=15, decimal_places=2)
    password: str = Field(min_length=1, max_length=128)
    description: str | None = None


class TransactionResponse(BaseModel):
    id: int
    transaction_reference: UUID
    transaction_type: str
    description: str | None
    status: str

    model_config = {"from_attributes": True}


# AUTHENTICATION

class UserSignup(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: str
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: str

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
