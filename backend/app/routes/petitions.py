import re
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request
from sqlalchemy import select

from app.database.store import petitions
from app.models.petition import Petition, Submission
from app.services.triage import analyse

router = APIRouter(prefix="/api/petitions", tags=["Petitions"])


def present(row):
    values = dict(row)
    code = f"CP-{values.pop('id'):04d}"
    return Petition(id=code, reference_code=code, **values)


@router.post("", status_code=201)
def submit(data: Submission, request: Request) -> Petition:
    """Save a synthetic petition with preliminary rule-based triage."""
    values = dict(**data.model_dump(), **analyse(data.text), status="pending",
                  created_at=datetime.now(timezone.utc).isoformat(), analysis_method="rules_v1")
    with request.app.state.db.begin() as conn:
        result = conn.execute(petitions.insert().values(**values))
        return present(dict(values, id=result.inserted_primary_key[0]))


@router.get("/{code}")
def detail(code: str, request: Request) -> Petition:
    if re.fullmatch(r"CP-[0-9]{4,18}", code):
        with request.app.state.db.connect() as conn:
            row = conn.execute(select(petitions).where(petitions.c.id == int(code[3:]))).mappings().first()
        if row and code == f"CP-{row['id']:04d}":
            return present(row)
    raise HTTPException(404, "Petition not found")
