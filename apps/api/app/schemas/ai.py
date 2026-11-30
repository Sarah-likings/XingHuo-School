"""AI 草稿出入参 schema。"""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.core.enums import TaskCategory


class AIDraftRequest(BaseModel):
    text: str = Field(min_length=1, max_length=200)


class AIDraftOut(BaseModel):
    category: TaskCategory
    title: str
    description: str
    reward: Decimal | None
    place: str | None
    deadline: datetime
