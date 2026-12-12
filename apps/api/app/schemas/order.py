"""订单出入参 schema。"""

from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    task_id: int
    employer_id: int
    taker_id: int | None
    status: str
    reward: Decimal | None
    apply_note: str | None
    assigned_at: datetime | None
    delivered_at: datetime | None
    completed_at: datetime | None
    created_at: datetime


class DeliverRequest(BaseModel):
    """交付时附带的完成说明（可空，最长 200 字）。"""

    note: str | None = Field(default=None, max_length=200)


class AppealRequest(BaseModel):
    reason: str = Field(min_length=1, max_length=200)


class ArbitrateRequest(BaseModel):
    decision: Literal["REFUND", "SETTLE"]
    remark: str | None = Field(default=None, max_length=200)


# ---------------------------------------------------------------------------
# 读接口（订单列表 / 详情 / 事件 / 申请列表）
# 说明：这些是前端页面直出所必需的只读契约，补充在《技术要求》附录 A 之外，
# 变更原因见 PR 描述「接口变更」一节。
# ---------------------------------------------------------------------------


class OrderListItemOut(OrderOut):
    """订单列表项：额外带任务标题、对方昵称、我的角色，供列表直接渲染。"""

    task_title: str | None = None
    counterpart_nickname: str | None = None
    my_role: Literal["employer", "taker", "other"] = "other"


class OrderEventOut(BaseModel):
    """状态迁移事件（订单详情页的时间线）。"""

    model_config = ConfigDict(from_attributes=True)

    id: int
    order_id: int
    from_status: str
    to_status: str
    operator_id: int | None
    remark: str | None
    created_at: datetime


class OrderTaskBrief(BaseModel):
    """订单详情里内联的任务摘要，省掉前端二次请求。"""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    category: str
    reward: Decimal
    place: str
    deadline: datetime | None
    status: str


class OrderDetailOut(OrderOut):
    """订单详情：订单 + 任务摘要 + 双方昵称 + 我的角色 + 事件时间线。"""

    task: OrderTaskBrief
    employer_nickname: str | None
    taker_nickname: str | None
    my_role: Literal["employer", "taker", "other"]
    has_reviewed: bool
    events: list[OrderEventOut]


class ApplyItemOut(BaseModel):
    """任务详情页里雇主看到的申请列表。"""

    order_id: int
    taker_id: int
    taker_nickname: str | None
    taker_credit_score: int | None
    note: str | None
    status: str
    created_at: datetime
