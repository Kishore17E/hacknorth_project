from fastapi.testclient import TestClient
import pytest
from app.main import create_app
from app.services.triage import analyse


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(tmp_path / "demo.db")) as client:
        yield client


def create(client, locality="Demo"):
    r = client.post("/api/petitions", json={"text": "No water supply", "language": "en", "locality": locality})
    assert r.status_code == 201
    return r.json()["id"]


def test_merge_unlink(client):
    a, b, c = create(client), create(client), create(client, "Other")
    data = {"lead_reference": b, "member_references": [a, c]}
    assert client.post("/api/incidents", json=data).status_code == 409
    assert client.get("/api/petitions/" + a).json()["incident_id"] is None
    data["member_references"] = [a]
    result = client.post("/api/incidents", json=data)
    assert result.status_code == 200 and len(result.json()) == 2
    inc = result.json()[0]["incident_id"]
    assert client.get("/api/petitions/" + a).json()["incident_primary"] == b
    saved = client.patch('/api/petitions/' + b + '/review', json={'status':'assigned','assignee':'Team A'})
    assert saved.status_code == 200
    sibling = client.get('/api/petitions/' + a).json()
    assert sibling['assignee'] == 'Team A' and sibling['status'] == 'assigned'
    assert client.delete(f"/api/incidents/{inc}/members/{a}").json()["incident_id"] is None
    assert client.get("/api/petitions/" + b).json()["incident_id"] is None


def test_reopen_and_rate_again(client):
    path = "/api/petitions/" + create(client)
    url = path + "/feedback"
    body = {"rating": 1, "reopen": True, "comment": "Still dry"}
    assert client.post(url, json=body).status_code == 409
    client.patch(path + "/review", json={"status": "resolved"})
    assert client.post(url, json={"rating": 6}).status_code == 422
    assert client.post(url, json=body).status_code == 200
    saved = client.get(path).json()
    assert saved["feedback"]["comment"] == "Still dry"
    assert saved["status"] == "under_review" and saved["reopened_count"] == 1
    assert client.patch(path + "/status", json={"status": "resolved"}).json()["feedback"] is None
    assert client.post(url, json={"rating": 5}).json()["feedback"]["rating"] == 5
    assert client.post(url, json=body).status_code == 409


def test_reopen_without_rating(client):
    path = "/api/petitions/" + create(client)
    url = path + "/feedback"
    client.patch(path + "/review", json={"status": "resolved"})
    assert client.post(url, json={"comment": "No stars"}).status_code == 422
    saved = client.post(url, json={"reopen": True})
    assert saved.status_code == 200
    assert saved.json()["feedback"]["rating"] is None
    assert saved.json()["status"] == "under_review"


def test_legacy_feedback_table_accepts_missing_rating(tmp_path):
    import sqlite3
    from app.database.store import open_store
    db = tmp_path / "legacy.db"
    with sqlite3.connect(db) as conn:
        conn.execute("CREATE TABLE petitions (id INTEGER PRIMARY KEY)")
        conn.execute("CREATE TABLE feedback (id INTEGER PRIMARY KEY, petition_id INTEGER NOT NULL "
                     "REFERENCES petitions(id), rating INTEGER NOT NULL, comment TEXT, "
                     "reopened INTEGER NOT NULL, at TEXT NOT NULL)")
        conn.execute("INSERT INTO petitions VALUES (1)")
        conn.execute("INSERT INTO feedback VALUES (1, 1, 4, 'kept', 0, '2026-01-01')")
    open_store(db).dispose()
    with sqlite3.connect(db) as conn:
        conn.execute("INSERT INTO feedback VALUES (2, 1, NULL, NULL, 1, '2026-01-02')")
        assert conn.execute("SELECT rating, comment FROM feedback ORDER BY id").fetchall() == [
            (4, "kept"), (None, None)]


def test_upload_and_retrieve(client):
    path = "/api/petitions/" + create(client)
    url = path + "/evidence"
    import base64
    png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=")
    good = ("files", ("example.png", png, "image/png"))
    bad = ("files", ("bad.png", b"<script>", "image/png"))
    assert client.post(url, files=[good, bad]).status_code == 415
    assert client.get(path).json()["evidence"] == []
    assert client.post(url, files=[good] * 6).status_code == 413
    item, = client.post(url, files=[good]).json()
    assert client.get(path).json()["evidence"] == [item]
    assert client.get(item["url"]).content == png


@pytest.mark.parametrize("language,text,dept", [
    ("hi", "तीन दिनों से पानी की सप्लाई नहीं आ रही है।", "Water"),
    ("ta", "தண்ணீர் வரவில்லை", "Water"),
    ("en", "A live wire is sparking.", "Electricity"),
])
def test_urgency(language, text, dept):
    result = analyse(text, language)
    assert result["department"] == dept
    assert result["urgency"] in ("high", "critical")
    assert len(result["summary"]) <= 140 and result["urgency_reason"]

def test_filtered_hotspots_and_recommendations(client):
    payload = dict(language="en", locality="Demo", text="No water supply", latitude=11, longitude=77)
    refs = [client.post("/api/petitions", json=payload).json()["id"] for _ in range(3)]
    assert client.post("/api/analytics/hotspots", json=refs[:2]).json() == []
    group, = client.post("/api/analytics/hotspots", json=refs).json()
    assert group["count"] == 3 and group["top_urgency"] == "high"
    recommendation, = client.get(f"/api/petitions/{refs[-1]}/recommendations").json()
    assert set(recommendation["related"]) == set(refs[:2])


def test_export_rejects_conflict_and_evaluation_overlap(tmp_path):
    from check_adaption import PREFIX, inspect_export
    import csv
    file = tmp_path / "dataset.csv"
    with file.open("w", newline="", encoding="utf8") as stream:
        writer = csv.writer(stream)
        writer.writerow(["prompt", "completion"])
        for text, dept in [("No water", "Water"), ("no water", "Police"),
                           ("Power cut", "Electricity"), ("Bins", "Invalid")]:
            writer.writerow([PREFIX + " " + text, dept])
    rows, flags, _ = inspect_export(file, {"power cut"})
    assert len(rows) == 1
    assert flags == {"conflict": 1, "evaluation overlap": 1, "invalid label": 1}
