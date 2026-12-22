"""钱包路由：余额查询。"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.response import paginated, success
from app.models.fund_flow import FundFlow
from app.models.user import User
from app.schemas.wallet import FundFlowOut, WalletOut
from app.services.wallet_service import WalletService

router = APIRouter(prefix="/wallet", tags=["wallet"])


@router.get("", summary="我的钱包")
def get_wallet(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    wallet = WalletService(db).summary(user.id)
    return success(data=WalletOut.model_validate(wallet).model_dump())


@router.get("/flows", summary="资金流水（分页）")
def list_flows(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    stmt = select(FundFlow).where(FundFlow.user_id == user.id)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = list(
        db.scalars(
            stmt.order_by(FundFlow.id.desc()).offset((page - 1) * page_size).limit(page_size)
        )
    )
    return paginated(
        [FundFlowOut.model_validate(r).model_dump() for r in rows], page, page_size, total
    )
