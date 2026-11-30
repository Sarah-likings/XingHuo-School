"""生活帖出入参 schema。"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PostCreateRequest(BaseModel):
    content: str = Field(min_length=1, max_length=1000)


class PostAuditRequest(BaseModel):
    approve: bool
    reject_reason: str | None = Field(default=None, max_length=200)


class PostOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    author_id: int
    content: str
    audit_status: str
    reject_reason: str | None
    created_at: datetime
