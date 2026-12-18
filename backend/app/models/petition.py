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


Department = Literal["Water", "Roads", "Electricity", "Sanitation", "Health", "Police"]
Urgency = Literal["low", "medium", "high", "critical", "unassessed"]
Decision = Literal["confirmed", "rejected"]


class ReviewChange(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    author: str = Field("Officer", min_length=1, max_length=120)
    department: Department | None = None
    urgency: Urgency | None = None
    status: Status | None = None
    note: str | None = Field(None, min_length=1, max_length=1000)
    assignee: str | None = Field(None, min_length=1, max_length=200)
    duplicate_reference: str | None = Field(None, pattern=r"^CP-[0-9]{4,18}$")
    duplicate_decision: Decision | None = None
    escalation_acknowledged: Literal[True] | None = None

    @model_validator(mode="after")
    def check_changes(self):
        if (self.duplicate_reference is None) != (self.duplicate_decision is None):
            raise ValueError("Provide both duplicate reference and decision.")
        if not self.model_dump(exclude_none=True, exclude={"author"}):
            raise ValueError("At least one change is required.")
        return self


class Review(BaseModel):
    reviewed_at: datetime
    department: Department | None = None
    urgency: Urgency | None = None
    duplicate_decisions: dict[str, Decision] = Field(default_factory=dict)
    escalation_ack_at: datetime | None = None
    escalation_ack_by: str | None = None


class OfficerNote(BaseModel):
    text: str
    author: str
    at: datetime


class Petition(Submission):
    incident_id: str | None = None
    incident_primary: str | None = None
    feedback: dict | None = None
    reopened_count: int = 0
    evidence: list[dict] = Field(default_factory=list)
    review: Review | None = None
    notes: list[OfficerNote] = Field(default_factory=list)
    assignee: str | None = None
    id: str
    reference_code: str
    department: Department | None
    urgency: Urgency
    urgency_reason: str
    summary: str
    status: Status
    timeline: list[StatusEvent]
    updated_at: datetime | None = None
    resolved_at: datetime | None = None
    resolution_note: str | None = None
    created_at: datetime
    analysis_method: Literal["rules_v1", "manual_review", "regional_rules", "tfidf_logistic"] = "rules_v1"
    matching_available: bool = True
    matching_method: Literal["minilm", "tfidf"] = "tfidf"
    duplicate_count: int = 0
    similar: list = Field(default_factory=list)
