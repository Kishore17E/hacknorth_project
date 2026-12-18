"""Derive review groups from earlier matches. No changes to petition status or identity."""
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Query, Request
from pydantic import BaseModel
from sqlalchemy import select

from app.database.store import petitions
from app.models.petition import Department, Petition
from app.routes.petitions import read_records
from app.services.matching import normalise

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


class RepeatGroup(BaseModel):
    locality: str
    department: Department | None
    summary: str
    references: list[str]
    report_count: int
    open_count: int
    latest_at: datetime
    reported_after_resolution: bool


class DashboardStats(BaseModel):
    total: int
    open_count: int
    repeat_groups: list[RepeatGroup]


def department(p):
    return (p.review and p.review.department) or p.department


def is_open(p):
    return p.status not in ("resolved", "closed")


def decision(p, other):
    return p.review.duplicate_decisions.get(other.id) if p.review else None


def pair_score(new, old, scores):
    if department(new) and department(old) and department(new) != department(old):
        return 0
    decisions = (decision(new, old), decision(old, new))
    if "rejected" in decisions:
        return 0
    if "confirmed" in decisions:
        return 1
    return scores.get(old.id, 0)


def repeat_groups(records: list[Petition]):
    # Deterministic complete-link grouping prevents A~B~C chaining when A and C disagree.
    by_area = {}
    for p in sorted(records, key=lambda item: int(item.id[3:])):
        groups = by_area.setdefault(normalise(p.locality), [])
        scores = {m["id"]: m["similarity"] for m in p.similar}
        best, strength = None, 0
        for group in groups:
            weakest = min(pair_score(p, other, scores) for other in group)
            if weakest > strength:
                best, strength = group, weakest
        if best is None:
            groups.append([p])
        else:
            best.append(p)

    result = []
    for groups in by_area.values():
        for group in groups:
            if len(group) < 2:
                continue
            latest = max(group, key=lambda p: p.created_at)
            result.append(RepeatGroup(
                locality=group[0].locality,
                department=next((department(p) for p in group if department(p)), None),
                summary=latest.summary,
                references=[p.id for p in reversed(group)],
                report_count=len(group),
                open_count=sum(map(is_open, group)),
                latest_at=latest.created_at,
                reported_after_resolution=any(
                    p.resolved_at is not None and p.resolved_at < latest.created_at for p in group
                ),
            ))
    return sorted(result, key=lambda g: (g.open_count, g.report_count, g.latest_at), reverse=True)


@router.get("/stats")
def stats(request: Request, days: int = Query(0, ge=0, le=36500),
          departments: list[Department] | None = Query(None)) -> DashboardStats:
    query = select(petitions)
    if days:
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        query = query.where(petitions.c.created_at >= cutoff.isoformat())
    with request.app.state.db.connect() as conn:
        conn.exec_driver_sql("BEGIN")
        records = read_records(conn, query)
    if departments:
        records = [p for p in records if department(p) in departments]
    return DashboardStats(total=len(records), open_count=sum(map(is_open, records)),
                          repeat_groups=repeat_groups(records))
