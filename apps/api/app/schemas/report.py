"""举报出入参 schema。"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ReportCreateRequest(BaseModel):
    target_type: str = Field(min_length=1, max_length=12)
    target_id: int
    type: str = Field(min_length=1, max_length=16)
    detail: str = Field(min_length=1, max_length=300)


class ReportHandleRequest(BaseModel):
    approve: bool
    decision: str | None = Field(default=None, max_length=12)


class ReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    target_type: str
    target_id: int
    reporter_id: int
    type: str
    detail: str
    status: str
    decision: str | None
    handled_by: int | None
    handled_at: datetime | None
    created_at: datetime
