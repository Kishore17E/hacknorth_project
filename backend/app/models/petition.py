from datetime import datetime
from typing import Literal

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, model_validator


class Submission(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    text: str = Field(min_length=1, max_length=5000)
    language: Literal["en", "ta", "hi", "te", "ml", "kn", "bn", "mr", "gu", "pa", "ur"]
    address: str | None = Field(None, max_length=500)
    locality: str = Field(validation_alias=AliasChoices("locality", "location_name"),
                          min_length=1, max_length=200)
    title: str | None = Field(None, min_length=1, max_length=200)
    reference: str | None = Field(None, min_length=1, max_length=200)
    department_hint: str | None = Field(None, max_length=80)
    latitude: float | None = Field(None, ge=-90, le=90, strict=True)
    longitude: float | None = Field(None, ge=-180, le=180, strict=True)

    @model_validator(mode="after")
    def coordinates_together(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Supply both latitude and longitude or omit both.")
        return self


Status = Literal["pending", "submitted", "under_review", "assigned", "in_progress", "resolved", "closed"]


class StatusChange(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    status: Status
    note: str | None = Field(None, max_length=1000)


class StatusEvent(StatusChange):
    at: datetime


class Petition(Submission):
    id: str
    reference_code: str
    department: Literal["Water", "Roads", "Electricity", "Sanitation", "Health", "Police"] | None
    urgency: Literal["low", "medium", "high", "critical", "unassessed"]
    urgency_reason: str
    summary: str
    status: Status
    timeline: list[StatusEvent]
    updated_at: datetime | None = None
    resolved_at: datetime | None = None
    resolution_note: str | None = None
    created_at: datetime
    analysis_method: Literal["rules_v1", "manual_review"] = "rules_v1"
    matching_available: bool = True
    duplicate_count: int = 0
    similar: list = Field(default_factory=list)
