"""私聊业务：会话绑定、消息收发。"""

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.enums import MessageType
from app.core.exceptions import ForbiddenError, NotFoundError
from app.core.ws import manager
from app.models.chat_session import ChatSession
from app.models.message import Message
from app.models.order import Order
from app.models.user import User
from app.repositories.chat_repository import ChatSessionRepository, MessageRepository
from app.repositories.task_repository import TaskRepository


class ChatService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.session_repo = ChatSessionRepository(db)
        self.message_repo = MessageRepository(db)
        self.task_repo = TaskRepository(db)

    def create_session(self, user: User, task_id: int) -> ChatSession:
        """创建/获取会话：仅申请者可建，与任务强绑定。"""
        task = self.task_repo.get(task_id)
        if task is None or task.deleted_at is not None:
            raise NotFoundError("任务不存在")
        apply = self.db.scalar(
            select(Order).where(Order.task_id == task_id, Order.taker_id == user.id)
        )
        if apply is None:
            raise ForbiddenError("仅申请者可发起会话")
        session = self.session_repo.find_by_task_taker(task_id, user.id)
        if session:
            return session
        session = ChatSession(task_id=task_id, employer_id=task.publisher_id, taker_id=user.id)
        self.db.add(session)
        self.db.flush()
        return session

    def list_sessions(self, user: User) -> list[ChatSession]:
        return self.session_repo.list_by_user(user.id)

    def list_messages(
        self, user: User, session_id: int, page: int, page_size: int
    ) -> tuple[list[Message], int]:
        """消息列表：分页拉取，拉取后清空自己的未读。"""
        session = self._get_session_for_user(session_id, user.id)
        items, total = self.message_repo.list_by_session(session_id, page, page_size)
        if user.id == session.employer_id:
            session.unread_employer = 0
        else:
            session.unread_taker = 0
        return items, total

    def send_message(
        self, user: User, session_id: int, content: str
    ) -> tuple[Message, ChatSession]:
        """发送消息：先落库，更新 last_msg_at 与未读；推送由路由层完成。"""
        session = self._get_session_for_user(session_id, user.id)
        msg = Message(
            session_id=session_id,
            sender_id=user.id,
            type=MessageType.TEXT.value,
            content=content,
        )
        self.db.add(msg)
        self.db.flush()
        self.db.refresh(msg)

        session.last_msg_at = datetime.now(UTC)
        other_id = session.taker_id if user.id == session.employer_id else session.employer_id
        if not manager.is_online(session_id, other_id):
            if user.id == session.employer_id:
                session.unread_taker += 1
            else:
                session.unread_employer += 1
        return msg, session

    def _get_session_for_user(self, session_id: int, user_id: int) -> ChatSession:
        session = self.session_repo.get(session_id)
        if session is None or session.deleted_at is not None:
            raise NotFoundError("会话不存在")
        if user_id not in (session.employer_id, session.taker_id):
            raise ForbiddenError("非会话成员")
        return session
