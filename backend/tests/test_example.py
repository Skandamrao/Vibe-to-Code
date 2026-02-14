# ──────────────────────────────────────────────────────────
#  Backend Tests  –  FastAPI test client
#  Run:  pytest
# ──────────────────────────────────────────────────────────

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
async def client():
    """Async test client backed by the FastAPI app."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


# ── Health Check ──────────────────────────────────────────
@pytest.mark.anyio
async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert "timestamp" in data


# ── Example Routes ────────────────────────────────────────
@pytest.mark.anyio
async def test_get_all_examples(client):
    resp = await client.get("/api/example/")
    assert resp.status_code == 200
    items = resp.json()
    assert len(items) == 3
    assert items[0]["name"] == "Alpha"


@pytest.mark.anyio
async def test_get_example_by_id(client):
    resp = await client.get("/api/example/2")
    assert resp.status_code == 200
    assert resp.json()["name"] == "Beta"


@pytest.mark.anyio
async def test_get_example_not_found(client):
    resp = await client.get("/api/example/999")
    assert resp.status_code == 404
