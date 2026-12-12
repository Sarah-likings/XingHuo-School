"""钱包出入参 schema。"""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class WalletOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    available: Decimal
    frozen: Decimal
    total_income: Decimal


class FundFlowOut(BaseModel):
    """资金流水（只增不改）。type ∈ RECHARGE/FREEZE/SETTLE/REFUND/CLEAR。"""

    model_config = ConfigDict(from_attributes=True)

    id: int
    order_id: int | None
    type: str
    amount: Decimal
    balance_after: Decimal
    remark: str | None
    created_at: datetime
