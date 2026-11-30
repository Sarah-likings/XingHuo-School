"""举报路由：提交举报。"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.response import success
from app.models.user import User
from app.schemas.report import ReportCreateRequest, ReportOut
from app.services.report_service import ReportService

router = APIRouter(prefix="/reports", tags=["reports"])


@router.post("", status_code=201, summary="提交举报")
def create_report(
    data: ReportCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    report = ReportService(db).create(
        user, data.target_type, data.target_id, data.type, data.detail
    )
    return success(data=ReportOut.model_validate(report).model_dump())
