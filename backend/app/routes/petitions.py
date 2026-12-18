import re
from collections import defaultdict
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query, Request
from sqlalchemy import select, update

from app.database.store import events, petitions, reviews
from app.models.petition import OfficerNote, Review, ReviewChange, Petition, StatusChange, StatusEvent, Submission
from app.services.matching import matches_by_id
from app.services.triage import analyse
from app.routes.workflows import enrich, members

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


def apply_review(item, event):
    change = event["changes"]
    at = datetime.fromisoformat(event["at"])
    review = item.review or Review(reviewed_at=at)
    review.reviewed_at = at
    if "department" in change:
        review.department = change["department"]
    if "urgency" in change:
        review.urgency = change["urgency"]
    if "assignee" in change:
        item.assignee = change["assignee"]
    if "note" in change:
        item.notes.append(OfficerNote(text=change["note"], author=event["author"], at=at))
    if "duplicate_reference" in change:
        review.duplicate_decisions[change["duplicate_reference"]] = change["duplicate_decision"]
    if change.get("escalation_acknowledged"):
        review.escalation_ack_at = at
        review.escalation_ack_by = event["author"]
    item.review = review
    item.updated_at = max(item.updated_at or at, at)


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
    corpus = {r["id"]: dict(r) for r in conn.execute(select(petitions)).mappings()}
    # Use the latest officer correction for matching, while keeping original triage intact.
    for pid, changes in conn.execute(select(reviews.c.petition_id, reviews.c.changes).order_by(reviews.c.id)):
        if "department" in changes:
            corpus[pid]["department"] = changes["department"]
    method, matches = matches_by_id(corpus.values(), {r["id"] for r in rows})
    decisions = defaultdict(list)
    query_reviews = select(reviews).where(
        reviews.c.petition_id.in_([row["id"] for row in rows])
    ).order_by(reviews.c.id)
    for event in conn.execute(query_reviews).mappings():
        decisions[event["petition_id"]].append(event)
    records = []
    for row in rows:
        item = present(row, history[row["id"]])
        for event in decisions[row["id"]]:
            apply_review(item, event)
        item.matching_method = method
        item.similar = matches[row["id"]]
        item.duplicate_count = len(item.similar)
        records.append(item)
    enrich(conn, {row["id"]: item for row, item in zip(rows, records)})
    return records


def find_one(conn, number):
    records = read_records(conn, select(petitions).where(petitions.c.id == number))
    if not records:
        raise HTTPException(404, "Petition not found")
    return records[0]


@router.post("", status_code=201)
def submit(data: Submission, request: Request) -> Petition:
    result = analyse(data.text, data.language)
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
    """Same-locality review candidates, strongest first."""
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


@router.patch("/{code}/review")
def review_petition(code: str, data: ReviewChange, request: Request) -> Petition:
    """Append a partial officer review without replacing the original triage."""
    number = parse_code(code)
    with request.app.state.db.begin() as conn:
        conn.exec_driver_sql("BEGIN IMMEDIATE")
        current = find_one(conn, number)
        if data.duplicate_reference:
            other = parse_code(data.duplicate_reference)
            if other == number:
                raise HTTPException(422, "Cannot mark a petition as its own duplicate")
            if conn.scalar(select(petitions.c.id).where(petitions.c.id == other)) is None:
                raise HTTPException(404, "Duplicate reference not found")
        at = now()
        status = "pending" if data.status == "submitted" else data.status
        if status and status != current.status:
            conn.execute(update(petitions).where(petitions.c.id == number).values(status=status))
            conn.execute(events.insert().values(petition_id=number, status=status, at=at))
        if current.incident_id and (status or data.assignee):
            lead = parse_code(current.incident_primary)
            siblings = conn.execute(select(petitions.c.id, petitions.c.status)
                .join(members, petitions.c.id == members.c.petition_id)
                .where(members.c.lead == lead, petitions.c.id != number,
                       petitions.c.status.not_in(["closed", "resolved"]))).all()
            for sibling in siblings:
                if status and sibling.status != status:
                    conn.execute(update(petitions).where(petitions.c.id == sibling.id).values(status=status))
                    conn.execute(events.insert().values(petition_id=sibling.id, status=status, at=at))
                if data.assignee:
                    conn.execute(reviews.insert().values(petition_id=sibling.id, at=at, author=data.author,
                                                          changes={"assignee": data.assignee}))
        conn.execute(reviews.insert().values(
            petition_id=number, at=at, author=data.author,
            changes=data.model_dump(exclude_none=True, exclude={"author"}),
        ))
        return find_one(conn, number)
