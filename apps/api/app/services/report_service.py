"""举报业务：提交、处理。"""

from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.core.enums import ReportStatus
from app.core.exceptions import ConflictError, NotFoundError
from app.models.audit_log import AuditLog
from app.models.report import Report
from app.models.user import User
from app.repositories.report_repository import ReportRepository


class ReportService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.report_repo = ReportRepository(db)

    def create(
        self, user: User, target_type: str, target_id: int, type_: str, detail: str
    ) -> Report:
        report = Report(
            reporter_id=user.id,
            target_type=target_type,
            target_id=target_id,
            type=type_,
            detail=detail,
            status=ReportStatus.PENDING.value,
        )
        self.db.add(report)
        self.db.flush()
        return report

    def page(self, page: int, page_size: int) -> tuple[list[Report], int]:
        return self.report_repo.page(page, page_size)

    def handle(self, admin: User, report_id: int, approve: bool, decision: str | None) -> Report:
        """处理举报：属实（DECIDED）或驳回（REJECTED），写审计。"""
        report = self.report_repo.get(report_id)
        if report is None or report.deleted_at is not None:
            raise NotFoundError("举报不存在")
        if report.status != ReportStatus.PENDING.value:
            raise ConflictError("该举报已处理")
        if approve:
            report.status = ReportStatus.DECIDED.value
            report.decision = decision
        else:
            report.status = ReportStatus.REJECTED.value
        report.handled_by = admin.id
        report.handled_at = datetime.now(UTC)
        self.db.add(
            AuditLog(
                actor_id=admin.id,
                action="HANDLE_REPORT",
                target_type="report",
                target_id=report.id,
                detail={"result": "approve" if approve else "reject"},
            )
        )
        return report
