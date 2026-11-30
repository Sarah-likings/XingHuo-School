"""举报数据访问。"""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.report import Report
from app.repositories.base import BaseRepository


class ReportRepository(BaseRepository[Report]):
    def __init__(self, db: Session) -> None:
        super().__init__(db, Report)

    def page(self, page: int, page_size: int) -> tuple[list[Report], int]:
        stmt = select(Report).order_by(Report.created_at.desc())
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        items = list(self.db.scalars(stmt.offset((page - 1) * page_size).limit(page_size)))
        return items, total
