"""生活帖数据访问。"""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.post import Post
from app.repositories.base import BaseRepository


class PostRepository(BaseRepository[Post]):
    def __init__(self, db: Session) -> None:
        super().__init__(db, Post)

    def page_approved(self, page: int, page_size: int) -> tuple[list[Post], int]:
        stmt = select(Post).where(Post.audit_status == "APPROVED", Post.deleted_at.is_(None))
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        items = list(
            self.db.scalars(
                stmt.order_by(Post.created_at.desc())
                .offset((page - 1) * page_size)
                .limit(page_size)
            )
        )
        return items, total
