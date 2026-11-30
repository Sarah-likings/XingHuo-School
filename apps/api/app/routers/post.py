"""生活帖路由：发布、列表。"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.response import paginated, success
from app.models.user import User
from app.schemas.post import PostCreateRequest, PostOut
from app.services.post_service import PostService

router = APIRouter(prefix="/posts", tags=["posts"])


@router.post("", status_code=201, summary="发布生活帖")
def create_post(
    data: PostCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    post = PostService(db).create(user, data.content)
    return success(data=PostOut.model_validate(post).model_dump())


@router.get("", summary="生活帖列表")
def list_posts(page: int = 1, page_size: int = 20, db: Session = Depends(get_db)) -> dict:
    items, total = PostService(db).page_approved(page, page_size)
    return paginated(
        [PostOut.model_validate(p).model_dump() for p in items], page, page_size, total
    )
