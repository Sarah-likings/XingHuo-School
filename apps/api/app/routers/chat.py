"""私聊路由：会话与消息。"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_verified
from app.core.exceptions import ServiceUnavailableError
from app.core.readonly import is_readonly
from app.core.response import paginated, success
from app.core.ws import manager
from app.models.task import Task
from app.models.user import User
from app.schemas.chat import MessageCreateRequest, MessageOut, SessionCreateRequest, SessionOut
from app.services.chat_service import ChatService

router = APIRouter(prefix="/chat", tags=["chat"])


def _enrich_session(db: Session, session) -> dict:
    """补齐展示字段：任务标题 + 双方昵称。"""
    data = SessionOut.model_validate(session).model_dump()
    task = db.get(Task, session.task_id)
    employer = db.get(User, session.employer_id)
    taker = db.get(User, session.taker_id)
    data["task_title"] = task.title if task else None
    data["employer_nickname"] = employer.nickname if employer else None
    data["taker_nickname"] = taker.nickname if taker else None
    return data


@router.post("/sessions", status_code=201, summary="创建/获取会话")
def create_session(
    data: SessionCreateRequest,
    user: User = Depends(require_verified),
    db: Session = Depends(get_db),
) -> dict:
    session = ChatService(db).create_session(user, data.task_id)
    return success(data=_enrich_session(db, session))


@router.get("/sessions", summary="我的会话列表")
def list_sessions(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> dict:
    sessions = ChatService(db).list_sessions(user)
    return success(data=[_enrich_session(db, item) for item in sessions])


@router.get("/sessions/{session_id}/messages", summary="消息列表")
def list_messages(
    session_id: int,
    page: int = 1,
    page_size: int = 20,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    items, total = ChatService(db).list_messages(user, session_id, page, page_size)
    return paginated(
        [MessageOut.model_validate(m).model_dump() for m in items], page, page_size, total
    )


@router.post("/sessions/{session_id}/messages", status_code=201, summary="发送消息")
async def send_message(
    session_id: int,
    data: MessageCreateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    if is_readonly():
        raise ServiceUnavailableError("系统对账异常，当前处于只读模式")
    # 先落库（同步 service），再推送（推送失败不影响落库）
    msg, _session = ChatService(db).send_message(user, session_id, data.content)
    payload = MessageOut.model_validate(msg).model_dump()
    await manager.send_to_session(session_id, payload)
    return success(data=payload)
