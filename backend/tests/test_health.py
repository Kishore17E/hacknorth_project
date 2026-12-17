import asyncio

import httpx
import pytest

from app.main import app


def request(method, **kwargs):
    async def send():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            return await client.request(method, "/api/health", **kwargs)

    return asyncio.run(send())


def test_health_contract():
    response = request("GET")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.parametrize("origin", ["http://localhost:5173", "http://127.0.0.1:5173"])
def test_vite_preflight(origin):
    response = request("OPTIONS", headers={
        "Origin": origin,
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "content-type",
    })
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin


def test_unlisted_origin_gets_no_cors_permission():
    response = request("GET", headers={"Origin": "https://unknown.example"})
    assert "access-control-allow-origin" not in response.headers
