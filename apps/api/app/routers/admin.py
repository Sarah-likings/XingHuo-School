"""后台管理路由：认证审核、申诉裁决、生活帖审核、举报处理。"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_admin
from app.core.response import paginated, success
from app.models.student_verify import StudentVerify
from app.models.user import User
from app.schemas.order import ArbitrateRequest, OrderOut
from app.schemas.post import PostAuditRequest, PostOut
from app.schemas.report import ReportHandleRequest, ReportOut
from app.schemas.verify import VerifyOut, VerifyReviewRequest
from app.services.order_service import OrderService
from app.services.post_service import PostService
from app.services.report_service import ReportService
from app.services.verify_service import VerifyService
from app.services.wallet_service import WalletService

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post("/verify/{verify_id}", summary="审核学生证认证")
def review_verify(
    verify_id: int,
    data: VerifyReviewRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    record = VerifyService(db).review(admin, verify_id, data.approve, data.reject_reason)
    return success(data=VerifyOut.model_validate(record).model_dump())


@router.post("/orders/{order_id}/arbitrate", summary="裁决申诉（退款/结算）")
def arbitrate_order(
    order_id: int,
    data: ArbitrateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    order = OrderService(db).arbitrate(admin, order_id, data.decision, data.remark)
    return success(data=OrderOut.model_validate(order).model_dump())


@router.post("/orders/check-overdue", summary="超时兜底（手动触发）")
def check_overdue(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    count = OrderService(db).check_overdue()
    return success(data={"processed": count})


@router.post("/orders/reconcile", summary="资金对账（手动触发）")
def reconcile(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    result = WalletService(db).reconcile()
    return success(data=result)


@router.post("/posts/{post_id}/audit", summary="审核生活帖")
def audit_post(
    post_id: int,
    data: PostAuditRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    post = PostService(db).audit(admin, post_id, data.approve, data.reject_reason)
    return success(data=PostOut.model_validate(post).model_dump())


@router.get("/reports", summary="举报列表")
def list_reports(
    page: int = 1,
    page_size: int = 20,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    items, total = ReportService(db).page(page, page_size)
    return paginated(
        [ReportOut.model_validate(r).model_dump() for r in items], page, page_size, total
    )


@router.post("/reports/{report_id}/handle", summary="处理举报")
def handle_report(
    report_id: int,
    data: ReportHandleRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    report = ReportService(db).handle(admin, report_id, data.approve, data.decision)
    return success(data=ReportOut.model_validate(report).model_dump())


@router.get("/verify", summary="认证申请列表（管理端审核台）")
def list_verifies(
    status: str = Query(default="PENDING"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict:
    stmt = select(StudentVerify).where(StudentVerify.deleted_at.is_(None))
    if status != "ALL":
        stmt = stmt.where(StudentVerify.status == status)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = list(
        db.scalars(
            stmt.order_by(StudentVerify.id.desc()).offset((page - 1) * page_size).limit(page_size)
        )
    )
    return paginated(
        [VerifyOut.model_validate(r).model_dump() for r in rows], page, page_size, total
    )
