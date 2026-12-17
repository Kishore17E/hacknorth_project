from datetime import datetime
from typing import Literal

from pydantic import AliasChoices, BaseModel, ConfigDict, Field, model_validator


class Submission(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    text: str = Field(min_length=1, max_length=5000)
    language: Literal["en"]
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


class Petition(Submission):
    id: str
    reference_code: str
    department: Literal["Water", "Roads", "Electricity", "Sanitation", "Health", "Police"] | None
    urgency: Literal["low", "medium", "high", "critical"]
    urgency_reason: str
    summary: str
    status: Literal["pending"]
    created_at: datetime
    analysis_method: Literal["rules_v1"] = "rules_v1"
    matching_available: bool = False
    similar: list = Field(default_factory=list)
