import re
from collections import defaultdict
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query, Request
from sqlalchemy import select, update

from app.database.store import events, petitions
from app.models.petition import Petition, StatusChange, StatusEvent, Submission
from app.services.matching import matches_by_id
from app.services.triage import analyse

router = APIRouter(prefix="/api/petitions", tags=["Petitions"])


def now():
    return datetime.now(timezone.utc).isoformat()


def parse_code(code):
    if re.fullmatch(r"CP-[0-9]{4,18}", code):
        number = int(code[3:])
        if code == f"CP-{number:04d}":
            return number
    raise HTTPException(404, "Petition not found")


def present(row, history=()):
    values = dict(row)
    code = f"CP-{values.pop('id'):04d}"
    timeline = [StatusEvent(status="pending", at=values["created_at"]), *history]
    last = timeline[-1]
    resolved = last.status in {"resolved", "closed"}
    resolution = last
    if last.status == "closed":
        for event in reversed(timeline[:-1]):
            if event.status not in {"resolved", "closed"}:
                break
            if event.status == "resolved":
                resolution = event
                break
    return Petition(
        id=code, reference_code=code, timeline=timeline,
        updated_at=last.at if history else None,
        resolved_at=resolution.at if resolved else None,
        resolution_note=resolution.note if resolved else None,
        **values,
    )


def read_records(conn, query):
    rows = conn.execute(query).mappings().all()
    if not rows:
        return []
    history = defaultdict(list)
    changes = select(events).where(events.c.petition_id.in_(
        [row["id"] for row in rows]
    )).order_by(events.c.id)
    for change in conn.execute(changes).mappings():
        history[change["petition_id"]].append(StatusEvent(
            status=change["status"], note=change["note"], at=change["at"]
        ))
    matches = matches_by_id(conn.execute(select(petitions)).mappings(), {r["id"] for r in rows})
    records = []
    for row in rows:
        item = present(row, history[row["id"]])
        item.similar = matches[row["id"]]
        item.duplicate_count = len(item.similar)
        records.append(item)
    return records


def find_one(conn, number):
    records = read_records(conn, select(petitions).where(petitions.c.id == number))
    if not records:
        raise HTTPException(404, "Petition not found")
    return records[0]


@router.post("", status_code=201)
def submit(data: Submission, request: Request) -> Petition:
    """Save a synthetic petition. Only English text has automatic triage."""
    if data.language == "en":
        result = dict(**analyse(data.text), analysis_method="rules_v1")
    else:
        result = dict(
            department=None, urgency="unassessed", analysis_method="manual_review",
            urgency_reason="Manual review required. No automatic urgency assessment for this language.",
            summary=" ".join(data.text.split())[:140],
        )
    values = dict(**data.model_dump(), **result, status="pending", created_at=now())
    with request.app.state.db.begin() as conn:
        record = conn.execute(petitions.insert().values(**values))
        return find_one(conn, record.inserted_primary_key[0])


@router.get("")
def list_petitions(request: Request, limit: int | None = Query(None, ge=1)) -> list[Petition]:
    query = select(petitions).order_by(petitions.c.id.desc()).limit(limit)
    with request.app.state.db.connect() as conn:
        conn.exec_driver_sql("BEGIN")
        return read_records(conn, query)


@router.get("/{code}")
def detail(code: str, request: Request) -> Petition:
    with request.app.state.db.connect() as conn:
        conn.exec_driver_sql("BEGIN")
        return find_one(conn, parse_code(code))


@router.get("/{code}/duplicates")
def duplicates(code: str, request: Request) -> list[dict]:
    """Same-locality TF-IDF candidates, strongest first."""
    return detail(code, request).similar


@router.patch("/{code}/status")
def change_status(code: str, data: StatusChange, request: Request) -> Petition:
    """Record a demo officer decision and its optional synthetic note atomically."""
    number = parse_code(code)
    with request.app.state.db.begin() as conn:
        conn.exec_driver_sql("BEGIN IMMEDIATE")
        current = find_one(conn, number)
        status = "pending" if data.status == "submitted" else data.status
        note = data.note or None
        if current.status == status and (not note or current.timeline[-1].note == note):
            return current
        conn.execute(update(petitions).where(petitions.c.id == number).values(status=status))
        conn.execute(events.insert().values(petition_id=number, status=status, note=note, at=now()))
        return find_one(conn, number)
