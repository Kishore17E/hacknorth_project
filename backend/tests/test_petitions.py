import asyncio

import httpx
import pytest

from app.main import create_app
from app.services.triage import analyse


def call(path, method="POST", suffix="", **kwargs):
    # Start a new app on the same file each time to verify persistence.
    async def run():
        app = create_app(path)
        async with app.router.lifespan_context(app):
            async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                                         base_url="http://test") as client:
                return await client.request(method, "/api/petitions" + suffix, **kwargs)
    return asyncio.run(run())


sample = dict(text=" No water supply for three days. ", locality=" Anna Nagar ", language="en")


def test_persist_and_reload(tmp_path):
    db = tmp_path / "test.db"
    response = call(db, json=sample)
    assert response.status_code == 201
    p = response.json()
    assert p["text"] == sample["text"].strip() and p["locality"] == "Anna Nagar"
    assert p["department"] == "Water" and p["urgency"] == "high"
    assert p["status"] == "pending" and p["id"] == p["reference_code"] == "CP-0001"
    assert p["matching_available"] and p["similar"] == []
    assert call(db, "GET", "/" + p["id"]).json() == p
    assert call(db, "GET", "/CP-9999").status_code == 404


def test_react_v2(tmp_path):
    data = dict(title="Streetlight", text="Streetlight. A live wire is exposed.",
                location_name="Demo Street", latitude=13.08, longitude=80.27,
                language="en", department_hint="Water")
    response = call(tmp_path / "test.db", json=data)
    assert response.status_code == 201
    p = response.json()
    assert p["department"] == "Electricity" and p["urgency"] == "critical"
    assert p["locality"] == "Demo Street" and p["longitude"] == 80.27


@pytest.mark.parametrize("extra", [dict(text="  "), dict(locality=" "), dict(language="invalid"),
    dict(status="resolved"), dict(department="Police"), dict(latitude=12),
    dict(latitude=92, longitude=0), dict(text="x"*5001)])
def test_invalid_does_not_insert(tmp_path, extra):
    db = tmp_path / "invalid.db"
    assert call(db, json=sample | extra).status_code == 422
    assert call(db, json=sample).json()["id"] == "CP-0001"


@pytest.mark.parametrize("text,expected", [("Pothole", "Roads"), ("Garbage", "Sanitation"),
    ("Hospital", "Health"), ("Theft", "Police"), ("Please help", None),
    ("Garbage near a pothole", None),
    ("A live wire is hanging above the footpath near the bus stop.", "Electricity")])
def test_routing(text, expected):
    assert analyse(text)["department"] == expected


@pytest.mark.parametrize("text,language,department,urgency", [
    ("మా వీధిలో మూడు రోజులుగా నీరు రావడం లేదు.", "te", "Water", "high"),
    ("విద్యుత్ తీగ తెగి రోడ్డుపై పడి ఉంది.", "te", "Electricity", "critical"),
    ("मुख्य सड़क पर ट्रैफिक सिग्नल बंद है।", "hi", "Roads", "unassessed"),
    ("सीवर का पानी सड़क पर बह रहा है।", "hi", "Sanitation", "high"),
    ("Street light ரெண்டு வாரமா work ஆகல.", "ta", "Electricity", "unassessed"),
    ("Hamare area mein 2 din se paani nahi aa raha.", "en", "Water", "high")])
def test_regional_routing(text, language, department, urgency):
    result = analyse(text, language)
    assert (result["department"], result["urgency"]) == (department, urgency)


def test_v3_list_and_status_history(tmp_path):
    db = tmp_path / "demo.db"
    assert call(db, "GET").json() == []
    first = call(db, json=sample).json()
    form = dict(text="Overflowing garbage bins", title="Waste collection",
                language="en", department_hint=None, location_name="Test Town",
                address="Demo street", latitude=13.0, longitude=80.0)
    second = call(db, json=form).json()
    assert second["address"] == form["address"]
    assert call(db, "GET").json() == [second, first]
    assert call(db, "GET", "?limit=1").json() == [second]
    assert call(db, "GET", "?limit=0").status_code == 422
    url = "/" + first["id"] + "/status"
    for status in ("under_review", "assigned", "in_progress", "resolved"):
        data = dict(status=status, note="  Demo update  ")
        response = call(db, "PATCH", url, json=data)
        assert response.status_code == 200
        assert response.json()["status"] == status
    saved = call(db, "GET", "/" + first["id"]).json()
    assert saved["resolved_at"] == saved["updated_at"]
    assert saved["resolution_note"] == "Demo update"
    assert len(saved["timeline"]) == 5
    assert call(db, "PATCH", url, json=data).json() == saved
    reopened = call(db, "PATCH", url, json={"status": "submitted"}).json()
    assert reopened["status"] == "pending" and reopened["resolved_at"] is None
    assert call(db, "GET").json() == [second, reopened]


def test_bad_update(tmp_path):
    db = tmp_path / "demo.db"
    original = call(db, json=sample).json()
    for invalid in ({"status": "fake"}, {"status": "resolved", "urgency": "low"}):
        assert call(db, "PATCH", "/CP-0001/status", json=invalid).status_code == 422
    for code in ("CP-9999", "bad", "CP-00001"):
        assert call(db, "PATCH", f"/{code}/status", json={"status": "resolved"}).status_code == 404
    assert call(db, "GET").json() == [original]


def test_manual_review(tmp_path):
    data = dict(sample, language="ta", text="உதவி தேவை", address=None)
    result = call(tmp_path / "demo.db", json=data).json()
    assert result["text"] == data["text"]
    assert result["department"] is None and result["urgency"] == "unassessed"
    assert result["analysis_method"] == "manual_review"


def test_upgrade_existing_database(tmp_path):
    import sqlite3

    db = tmp_path / "demo.db"
    original = call(db, json=sample).json()
    with sqlite3.connect(db) as conn:
        conn.execute("ALTER TABLE petitions DROP COLUMN address")
        conn.execute("DROP TABLE status_events")
    conn.close()
    assert call(db, "GET").json() == [original]


def test_local_duplicate_candidates(tmp_path):
    db = tmp_path / "test.db"
    first = call(db, json=sample).json()
    call(db, json=sample | {"locality": "Other Town"})
    call(db, json=sample | {"text": "A streetlight is flickering"})
    second = call(db, json=sample | {"locality": "ANNA   NAGAR", "text": "No water supply for three days!"}).json()
    matches = call(db, "GET", "/" + second["id"] + "/duplicates").json()
    assert matches == second["similar"]
    assert second["duplicate_count"] == len(matches) == 1
    assert matches[0]["id"] == first["id"]
    assert 0.55 <= matches[0]["similarity"] <= 1
    assert call(db, "GET", "/CP-0001/duplicates").json() == []
    assert call(db, "GET", "/CP-9999/duplicates").status_code == 404
    assert call(db, "GET", "?limit=1").json()[0]["similar"] == matches


def test_closed_preserves_resolution(tmp_path):
    db = tmp_path / "demo.db"
    call(db, json=sample)
    url = "/CP-0001/status"
    resolved = call(db, "PATCH", url, json={"status": "resolved", "note": "Fixed"}).json()
    closed = call(db, "PATCH", url, json={"status": "closed"}).json()
    assert closed["status"] == "closed"
    assert closed["resolution_note"] == "Fixed"
    assert closed["resolved_at"] == resolved["resolved_at"]


def test_review_survives_restart_and_partial_updates(tmp_path):
    db = tmp_path / "review.db"
    first = call(db, json=sample).json()
    second = call(db, json=sample).json()
    path = "/" + second["id"]
    response = call(db, "PATCH", path + "/review", json={
        "department": "Roads", "urgency": "low", "status": "assigned",
        "assignee": "Demo team", "note": "Verify routing", "author": "Demo",
        "duplicate_reference": first["id"], "duplicate_decision": "confirmed",
    })
    assert response.status_code == 200
    assert call(db, "PATCH", path + "/review", json={
        "escalation_acknowledged": True, "author": "Supervisor", "note": "Checked",
    }).status_code == 200
    p = call(db, "GET", path).json()
    assert call(db, "GET").json()[0] == p
    assert p["department"] == "Water" and p["urgency"] == "high"
    assert p["review"]["department"] == "Roads" and p["review"]["urgency"] == "low"
    assert p["review"]["duplicate_decisions"] == {first["id"]: "confirmed"}
    assert p["review"]["escalation_ack_by"] == "Supervisor"
    assert p["assignee"] == "Demo team" and p["status"] == "assigned"
    assert p["timeline"][-1]["note"] is None
    assert [n["text"] for n in p["notes"]] == ["Verify routing", "Checked"]


@pytest.mark.parametrize("payload,expected", [
    ({}, 422), ({"author": "Officer"}, 422), ({"department": "Other"}, 422),
    ({"note": "  "}, 422), ({"duplicate_decision": "confirmed"}, 422),
    ({"duplicate_reference": "CP-0001", "duplicate_decision": "confirmed"}, 422),
    ({"duplicate_reference": "CP-9876", "duplicate_decision": "rejected", "status": "closed"}, 404),
])
def test_review_invalid_is_atomic(tmp_path, payload, expected):
    db = tmp_path / "invalid-review.db"
    before = call(db, json=sample).json()
    assert call(db, "PATCH", "/CP-0001/review", json=payload).status_code == expected
    assert call(db, "GET", "/CP-0001").json() == before


def test_dashboard_repeat_reports(tmp_path):
    db = tmp_path / "dashboard.db"

    def stats(params=None):
        async def run():
            app = create_app(db)
            async with app.router.lifespan_context(app):
                async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app),
                                             base_url="http://test") as client:
                    return await client.get("/api/dashboard/stats", params=params)
        return asyncio.run(run())

    assert stats().json() == {"total": 0, "open_count": 0, "repeat_groups": []}
    first = call(db, json=sample).json()["id"]
    call(db, "PATCH", f"/{first}/status", json={"status": "resolved"})
    second = call(db, json=sample | {"locality": "ANNA   NAGAR"}).json()["id"]
    call(db, json=sample | {"locality": "Other Town"})
    call(db, json=sample | {"text": "The drinking water smells of sewage."})
    data = stats({"days": 7}).json()
    assert data["total"] == 4 and data["open_count"] == 3
    group, = data["repeat_groups"]
    assert group["references"] == [second, first]
    assert group["report_count"] == 2 and group["open_count"] == 1
    assert group["reported_after_resolution"] is True
    assert stats({"departments": "Police"}).json()["repeat_groups"] == []
    assert stats({"departments": "Other"}).status_code == 422
    assert stats({"days": -1}).status_code == 422
    for decision, count in [("rejected", 0), ("confirmed", 1)]:
        response = call(db, "PATCH", f"/{second}/review", json={
            "duplicate_reference": first, "duplicate_decision": decision,
        })
        assert response.status_code == 200
        assert len(stats().json()["repeat_groups"]) == count
    call(db, "PATCH", f"/{second}/review", json={"department": "Police"})
    assert stats().json()["repeat_groups"] == []


def test_dashboard_avoids_chaining(tmp_path):
    from app.models.petition import Petition
    from app.routes.dashboard import repeat_groups

    p = Petition(**call(tmp_path / "chain.db", json=sample).json())
    def linked(i, earlier):
        return p.model_copy(update={"id": i, "similar": [{"id": earlier, "similarity": 0.9}]})

    b = linked("CP-0002", p.id)
    c = linked("CP-0003", b.id)
    groups = repeat_groups([c, b, p])
    assert [g.references for g in groups] == [[b.id, p.id]]
    assert not groups[0].reported_after_resolution
