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
    assert not p["matching_available"] and p["similar"] == []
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


@pytest.mark.parametrize("extra", [dict(text="  "), dict(locality=" "), dict(language="ta"),
    dict(status="resolved"), dict(department="Police"), dict(latitude=12),
    dict(latitude=92, longitude=0), dict(text="x"*5001)])
def test_invalid_does_not_insert(tmp_path, extra):
    db = tmp_path / "invalid.db"
    assert call(db, json=sample | extra).status_code == 422
    assert call(db, json=sample).json()["id"] == "CP-0001"


@pytest.mark.parametrize("text,expected", [("Pothole", "Roads"), ("Garbage", "Sanitation"),
    ("Hospital", "Health"), ("Theft", "Police"), ("Please help", None),
    ("Garbage near a pothole", None)])
def test_routing(text, expected):
    assert analyse(text)["department"] == expected
