"""私聊出入参 schema。"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SessionCreateRequest(BaseModel):
    task_id: int


class MessageCreateRequest(BaseModel):
    content: str = Field(min_length=1, max_length=1000)


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_id: int
    sender_id: int
    type: str
    content: str | None
    read_flag: bool
    created_at: datetime


class SessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    task_id: int
    employer_id: int
    taker_id: int
    last_msg_at: datetime | None
    unread_employer: int
    unread_taker: int
    # 展示用（由路由层 join 填充，非表字段）
    task_title: str | None = None
    employer_nickname: str | None = None
    taker_nickname: str | None = None
