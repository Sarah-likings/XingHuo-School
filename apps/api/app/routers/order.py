"""订单路由：选定冻结、交付、验收、回退、申诉，以及前端直出所需的只读接口。"""

from fastapi import APIRouter, Depends, Header, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_verified
from app.core.exceptions import ForbiddenError, NotFoundError
from app.core.response import paginated, success
from app.models.order import Order
from app.models.order_event import OrderEvent
from app.models.review import Review
from app.models.task import Task
from app.models.user import User
from app.schemas.order import (
    AppealRequest,
    DeliverRequest,
    OrderDetailOut,
    OrderEventOut,
    OrderListItemOut,
    OrderOut,
    OrderTaskBrief,
)
from app.services.order_service import OrderService

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("/{order_id}/assign", summary="选定接单人并冻结资金")
def assign_order(
    order_id: int,
    user: User = Depends(require_verified),
    db: Session = Depends(get_db),
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> dict:
    order = OrderService(db).assign(user, order_id, idempotency_key)
    return success(data=OrderOut.model_validate(order).model_dump())


@router.post("/{order_id}/deliver", summary="交付")
def deliver_order(
    order_id: int,
    data: DeliverRequest | None = None,
    user: User = Depends(require_verified),
    db: Session = Depends(get_db),
) -> dict:
    order = OrderService(db).deliver(user, order_id, data.note if data else None)
    return success(data=OrderOut.model_validate(order).model_dump())


@router.post("/{order_id}/accept", summary="验收通过并结算")
def accept_order(
    order_id: int,
    user: User = Depends(require_verified),
    db: Session = Depends(get_db),
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> dict:
    order = OrderService(db).accept(user, order_id, idempotency_key)
    return success(data=OrderOut.model_validate(order).model_dump())


@router.post("/{order_id}/reopen", summary="违约回退（重新开放）")
def reopen_order(
    order_id: int,
    user: User = Depends(require_verified),
    db: Session = Depends(get_db),
) -> dict:
    order = OrderService(db).reopen(user, order_id)
    return success(data=OrderOut.model_validate(order).model_dump())


@router.post("/{order_id}/appeal", summary="发起申诉")
def appeal_order(
    order_id: int,
    data: AppealRequest,
    user: User = Depends(require_verified),
    db: Session = Depends(get_db),
) -> dict:
    order = OrderService(db).appeal(user, order_id, data.reason)
    return success(data=OrderOut.model_validate(order).model_dump())


# ---------------------------------------------------------------------------
# 只读接口（新增）：我的订单列表、订单详情、事件时间线
# ---------------------------------------------------------------------------


def _order_detail(db: Session, order: Order, user: User) -> OrderDetailOut:
    """组装订单详情：任务摘要 + 双方昵称 + 我的角色 + 事件时间线。"""
    task = db.get(Task, order.task_id)
    if task is None:
        raise NotFoundError("任务不存在")

    employer = db.get(User, order.employer_id)
    taker = db.get(User, order.taker_id) if order.taker_id else None

    if order.employer_id == user.id:
        my_role = "employer"
    elif order.taker_id == user.id:
        my_role = "taker"
    else:
        my_role = "other"

    events = db.scalars(
        select(OrderEvent).where(OrderEvent.order_id == order.id).order_by(OrderEvent.id.asc())
    ).all()

    reviewed = db.scalar(
        select(Review.id).where(Review.order_id == order.id, Review.from_user == user.id).limit(1)
    )

    return OrderDetailOut(
        **OrderOut.model_validate(order).model_dump(),
        task=OrderTaskBrief.model_validate(task),
        employer_nickname=employer.nickname if employer else None,
        taker_nickname=taker.nickname if taker else None,
        my_role=my_role,
        has_reviewed=reviewed is not None,
        events=[OrderEventOut.model_validate(e) for e in events],
    )


@router.get("", summary="我的订单列表（按角色筛选）")
def list_my_orders(
    role: str = Query(default="all", pattern="^(all|employer|taker)$"),
    status: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    stmt = select(Order).where(Order.deleted_at.is_(None))
    if role == "employer":
        stmt = stmt.where(Order.employer_id == user.id)
    elif role == "taker":
        stmt = stmt.where(Order.taker_id == user.id)
    else:
        stmt = stmt.where((Order.employer_id == user.id) | (Order.taker_id == user.id))
    if status:
        stmt = stmt.where(Order.status == status)

    total = len(db.scalars(stmt).all())
    rows = db.scalars(
        stmt.order_by(Order.id.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()
    items = []
    for order in rows:
        task = db.get(Task, order.task_id)
        my_role = (
            "employer"
            if order.employer_id == user.id
            else "taker"
            if order.taker_id == user.id
            else "other"
        )
        other_id = order.taker_id if order.employer_id == user.id else order.employer_id
        other = db.get(User, other_id) if other_id else None
        items.append(
            OrderListItemOut(
                **OrderOut.model_validate(order).model_dump(),
                task_title=task.title if task else None,
                counterpart_nickname=other.nickname if other else None,
                my_role=my_role,
            ).model_dump()
        )
    return paginated(items, page, page_size, total)


@router.get("/{order_id}", summary="订单详情")
def get_order(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    order = db.get(Order, order_id)
    if order is None or order.deleted_at is not None:
        raise NotFoundError("订单不存在")
    if user.id not in (order.employer_id, order.taker_id) and user.role != "admin":
        raise ForbiddenError("无权查看该订单")
    return success(data=_order_detail(db, order, user).model_dump())


@router.get("/{order_id}/events", summary="订单状态事件时间线")
def list_order_events(
    order_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    order = db.get(Order, order_id)
    if order is None or order.deleted_at is not None:
        raise NotFoundError("订单不存在")
    if user.id not in (order.employer_id, order.taker_id) and user.role != "admin":
        raise ForbiddenError("无权查看该订单")
    events = db.scalars(
        select(OrderEvent).where(OrderEvent.order_id == order_id).order_by(OrderEvent.id.asc())
    ).all()
    return success(data=[OrderEventOut.model_validate(e).model_dump() for e in events])
