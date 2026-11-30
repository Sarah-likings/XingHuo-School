"""私聊数据访问（会话与消息）。"""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.chat_session import ChatSession
from app.models.message import Message
from app.repositories.base import BaseRepository


class ChatSessionRepository(BaseRepository[ChatSession]):
    def __init__(self, db: Session) -> None:
        super().__init__(db, ChatSession)

    def find_by_task_taker(self, task_id: int, taker_id: int) -> ChatSession | None:
        return self.db.scalar(
            select(ChatSession).where(
                ChatSession.task_id == task_id, ChatSession.taker_id == taker_id
            )
        )

    def list_by_user(self, user_id: int) -> list[ChatSession]:
        return list(
            self.db.scalars(
                select(ChatSession)
                .where((ChatSession.employer_id == user_id) | (ChatSession.taker_id == user_id))
                .order_by(ChatSession.last_msg_at.desc().nullslast())
            )
        )


class MessageRepository(BaseRepository[Message]):
    def __init__(self, db: Session) -> None:
        super().__init__(db, Message)

    def list_by_session(
        self, session_id: int, page: int, page_size: int
    ) -> tuple[list[Message], int]:
        stmt = select(Message).where(Message.session_id == session_id)
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        items = list(
            self.db.scalars(
                stmt.order_by(Message.created_at.desc())
                .offset((page - 1) * page_size)
                .limit(page_size)
            )
        )
        return items, total
