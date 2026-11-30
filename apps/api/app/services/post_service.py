"""生活帖业务：发布、审核。"""

from sqlalchemy.orm import Session

from app.core.enums import PostAuditStatus
from app.core.exceptions import ConflictError, NotFoundError, ValidationFailedError
from app.core.word_filter import has_transaction, scan_sensitive
from app.models.audit_log import AuditLog
from app.models.post import Post
from app.models.user import User
from app.repositories.post_repository import PostRepository


class PostService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.post_repo = PostRepository(db)

    def create(self, user: User, content: str) -> Post:
        """发布生活帖：违规词 + 交易信息检测，进审核队列。"""
        hit = scan_sensitive(content)
        if hit:
            raise ValidationFailedError(f"内容含违规词：{hit}")
        if has_transaction(content):
            raise ValidationFailedError("生活帖请勿发布交易信息，可改为发布任务")
        post = Post(author_id=user.id, content=content, audit_status=PostAuditStatus.PENDING.value)
        self.db.add(post)
        self.db.flush()
        return post

    def page_approved(self, page: int, page_size: int) -> tuple[list[Post], int]:
        return self.post_repo.page_approved(page, page_size)

    def audit(self, admin: User, post_id: int, approve: bool, reject_reason: str | None) -> Post:
        """审核生活帖：通过/驳回，写审计。"""
        post = self.post_repo.get(post_id)
        if post is None or post.deleted_at is not None:
            raise NotFoundError("帖子不存在")
        if post.audit_status != PostAuditStatus.PENDING.value:
            raise ConflictError("该帖子已审核")
        if approve:
            post.audit_status = PostAuditStatus.APPROVED.value
        else:
            post.audit_status = PostAuditStatus.REJECTED.value
            post.reject_reason = reject_reason
        self.db.add(
            AuditLog(
                actor_id=admin.id,
                action="AUDIT_POST",
                target_type="post",
                target_id=post.id,
                detail={"result": "approve" if approve else "reject"},
            )
        )
        return post
