"""Persistent demo workflow state, stored separately from the initial triage."""
from collections import defaultdict
from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request, UploadFile, Response
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import Column, ForeignKey, Integer, LargeBinary, Table, Text, select, update

from app.database.store import events, metadata, petitions
from app.models.petition import Petition

router = APIRouter(prefix="/api")
members = Table("incident_members", metadata,
    Column("petition_id", ForeignKey("petitions.id"), primary_key=True),
    Column("lead", ForeignKey("petitions.id"), nullable=False),
    Column("author", Text, nullable=False))
feedback = Table("feedback", metadata,
    Column("id", Integer, primary_key=True),
    Column("petition_id", ForeignKey("petitions.id"), nullable=False),
    Column("rating", Integer), Column("comment", Text),
    Column("reopened", Integer, nullable=False), Column("at", Text, nullable=False))
media = Table("evidence", metadata,
    Column("id", Text, primary_key=True),
    Column("petition_id", ForeignKey("petitions.id"), nullable=False),
    Column("mime", Text), Column("size", Integer), Column("at", Text),
    Column("body", LargeBinary, nullable=False))


def describe(row):
    return dict(id=row.id, kind=row.mime.split("/")[0], url=f"/api/evidence/{row.id}",
                file_name=f"evidence-{row.id[:8]}.{row.mime.split('/')[1]}",
                size_bytes=row.size, uploaded_at=row.at)


def enrich(conn, items):
    for pid, lead in conn.execute(select(members.c.petition_id, members.c.lead)
                                  .where(members.c.petition_id.in_(items.keys()))):
        items[pid].incident_id = f"INC-{lead:04d}"
        items[pid].incident_primary = f"CP-{lead:04d}"
    for row in conn.execute(select(feedback).where(feedback.c.petition_id.in_(items.keys()))
                            .order_by(feedback.c.id)):
        item = items[row.petition_id]
        item.reopened_count += row.reopened
        at = datetime.fromisoformat(row.at)
        if item.resolved_at and at < item.resolved_at:
            continue
        item.feedback = dict(rating=row.rating, comment=row.comment, at=row.at, reopened=bool(row.reopened))
    cols = [c for c in media.c if c.name != "body"]
    for row in conn.execute(select(*cols).where(media.c.petition_id.in_(items.keys()))):
        items[row.petition_id].evidence.append(describe(row))


class Rating(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    rating: int | None = Field(None, ge=1, le=5, strict=True)
    comment: str | None = Field(None, max_length=1000)
    reopen: bool = Field(False, strict=True)

    @model_validator(mode="after")
    def rating_or_reopen(self):
        # A reopen says "not fixed"; inventing a star rating for it would skew satisfaction.
        if self.rating is None and not self.reopen:
            raise ValueError("A rating is required unless the petition is reopened")
        return self


@router.post("/petitions/{code}/feedback")
def submit_feedback(code: str, data: Rating, request: Request) -> Petition:
    from app.routes.petitions import find_one, now, parse_code
    pid = parse_code(code)
    with request.app.state.db.begin() as conn:
        conn.exec_driver_sql("BEGIN IMMEDIATE")
        item = find_one(conn, pid)
        if not item.resolved_at or item.feedback:
            raise HTTPException(409, "Feedback requires a new resolution")
        at = now()
        conn.execute(feedback.insert().values(petition_id=pid, at=at, rating=data.rating,
                                              comment=data.comment, reopened=int(data.reopen)))
        if data.reopen:
            conn.execute(update(petitions).where(petitions.c.id == pid).values(status="under_review"))
            conn.execute(events.insert().values(petition_id=pid, status="under_review", at=at,
                                                note="Citizen requested another review."))
        return find_one(conn, pid)


class Incident(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    lead_reference: str
    member_references: list[str] = Field(min_length=1, max_length=200)
    author: str = Field("Officer", min_length=1, max_length=120)


@router.post("/incidents")
def merge(data: Incident, request: Request) -> list[Petition]:
    from app.routes.petitions import parse_code, read_records
    from app.services.matching import normalise
    lead = parse_code(data.lead_reference)
    ids = {parse_code(code) for code in data.member_references}
    if lead in ids:
        raise HTTPException(422, "A lead cannot be its own member")
    ids.add(lead)
    with request.app.state.db.begin() as conn:
        conn.exec_driver_sql("BEGIN IMMEDIATE")
        existing = dict(conn.execute(select(members.c.petition_id, members.c.lead)).all())
        if any(existing.get(pid, lead) != lead for pid in ids):
            raise HTTPException(409, "Unlink from the other incident first")
        ids.update(pid for pid, parent in existing.items() if parent == lead)
        query = select(petitions).where(petitions.c.id.in_(ids))
        records = read_records(conn, query)
        if len(records) != len(ids):
            raise HTTPException(404, "Unknown member")
        if len({normalise(p.locality) for p in records}) != 1:
            raise HTTPException(409, "Choose one locality")
        if any(p.review and any(p.review.duplicate_decisions.get(q.id) == "rejected"
                                for q in records) for p in records):
            raise HTTPException(409, "Clear rejected duplicate decisions before linking")
        primary = next(p for p in records if p.id == data.lead_reference)
        from app.database.store import reviews
        from app.routes.petitions import now
        for item in records:
            pid = parse_code(item.id)
            if pid == lead or item.status in ("resolved", "closed"):
                continue
            if primary.assignee and item.assignee != primary.assignee:
                conn.execute(reviews.insert().values(petition_id=pid, at=now(), author=data.author,
                                                      changes={"assignee": primary.assignee}))
        for pid in ids - existing.keys():
            conn.execute(members.insert().values(petition_id=pid, lead=lead, author=data.author))
        return read_records(conn, query)


@router.delete("/incidents/{incident}/members/{code}")
def unlink(incident: str, code: str, request: Request) -> Petition:
    from app.routes.petitions import find_one, parse_code
    pid = parse_code(code)
    with request.app.state.db.begin() as conn:
        conn.exec_driver_sql("BEGIN IMMEDIATE")
        lead = conn.scalar(select(members.c.lead).where(members.c.petition_id == pid))
        if not lead or incident != f"INC-{lead:04d}":
            raise HTTPException(404, "Unknown membership")
        remaining = list(conn.scalars(select(members.c.petition_id)
                         .where(members.c.lead == lead, members.c.petition_id != pid)))
        if len(remaining) < 2:
            conn.execute(members.delete().where(members.c.lead == lead))
        else:
            conn.execute(members.delete().where(members.c.petition_id == pid))
            if pid == lead:
                conn.execute(members.update().where(members.c.lead == lead).values(lead=min(remaining)))
        return find_one(conn, pid)


def detect(b):
    for prefix, mime in [(b"\xff\xd8\xff", "image/jpeg"), (b"\x89PNG\r\n\x1a\n", "image/png"),
                         (b"GIF8", "image/gif"), (b"BM", "image/bmp"), (b"\x1aE\xdf\xa3", "video/webm")]:
        if b.startswith(prefix):
            return mime
    if b.startswith(b"RIFF") and b[8:12] == b"WEBP":
        return "image/webp"
    if b[4:8] == b"ftyp":
        brand = b[8:12]
        if brand in (b"heic", b"heix", b"mif1", b"avif"):
            return {b"avif": "image/avif", b"mif1": "image/heif"}.get(brand, "image/heic")
        if brand in (b"mp41", b"mp42", b"isom", b"iso2", b"avc1", b"qt  "):
            return "video/quicktime" if brand == b"qt  " else "video/mp4"
    raise HTTPException(415, "Unsupported image or video format")


@router.post("/petitions/{code}/evidence")
def upload(code: str, files: list[UploadFile], request: Request):
    from app.routes.petitions import find_one, now, parse_code
    pid = parse_code(code)
    if len(files) > 6:
        raise HTTPException(413, "At most five images and one video")
    with request.app.state.db.begin() as conn:
        conn.exec_driver_sql("BEGIN IMMEDIATE")
        previous = find_one(conn, pid).evidence
        counts = defaultdict(int)
        for item in previous:
            counts[item["kind"]] += 1
        saved = []
        for file in files:
            mime = detect(file.file.read(32))
            file.file.seek(0)
            kind = mime.split("/")[0]
            counts[kind] += 1
            count, size = (5, 25) if kind == "image" else (1, 50)
            if counts[kind] > count or (file.size or 0) > size * 1048576:
                raise HTTPException(413, "Evidence count or size limit exceeded")
            key = uuid4().hex
            conn.execute(media.insert().values(id=key, petition_id=pid, mime=mime, at=now(),
                                               size=file.size, body=file.file.read()))
            saved.append(key)
        return [e for e in find_one(conn, pid).evidence if e["id"] in saved]


@router.get("/evidence/{key}")
def download(key: str, request: Request):
    with request.app.state.db.connect() as conn:
        row = conn.execute(select(media).where(media.c.id == key)).first()
    if not row:
        raise HTTPException(404, "Evidence not found")
    return Response(row.body, media_type=row.mime, headers={
        "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": "no-store"})


@router.post("/analytics/hotspots")
def hotspots(references: list[str], request: Request):
    from app.routes.petitions import parse_code, read_records
    from app.routes.dashboard import department, is_open
    from app.services.matching import normalise
    groups = defaultdict(list)
    ids = {parse_code(code) for code in references}
    with request.app.state.db.connect() as conn:
        conn.exec_driver_sql("BEGIN")
        for item in read_records(conn, select(petitions).where(petitions.c.id.in_(ids))):
            if department(item) and item.latitude is not None and item.longitude is not None:
                groups[normalise(item.locality), department(item)].append(item)
    levels = ["unassessed", "low", "medium", "high", "critical"]
    results = []
    for (_, dept), group in groups.items():
        n = len(group)
        if n >= 3:
            results.append(dict(
                location_name=group[0].locality, department=dept, count=n,
                open_count=sum(map(is_open, group)),
                latitude=sum(p.latitude for p in group) / n,
                longitude=sum(p.longitude for p in group) / n,
                top_urgency=max(((p.review and p.review.urgency) or p.urgency for p in group),
                                key=levels.index),
                petition_refs=[p.id for p in group]))
    return sorted(results, key=lambda x: (x["open_count"], x["count"]), reverse=True)


@router.get("/petitions/{code}/recommendations")
def recommendations(code: str, request: Request):
    from app.routes.petitions import detail
    from app.routes.dashboard import department, is_open
    p = detail(code, request)
    if not department(p) or not is_open(p):
        return []
    priority = (p.review and p.review.urgency) or p.urgency
    related = [m["id"] for m in p.similar
               if not p.review or m["id"] not in p.review.duplicate_decisions]
    if priority == "critical":
        action, reason = "Escalate for immediate officer review", "Current priority is critical."
    elif related:
        action, reason = "Review possible duplicates", "Earlier reports match in this locality."
    elif not p.assignee:
        action, reason = "Assign a field team", "No team has been assigned."
    else:
        return []
    return [dict(title=action, action=action, reason=reason, related=related,
                 priority=priority, department=department(p), requires_approval=True)]
