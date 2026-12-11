# ──────────────────────────────────────────────────────────
#  Backend Tests  –  FastAPI test client covering all endpoints
#  Run:  pytest
# ──────────────────────────────────────────────────────────

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app


@pytest.fixture
def test_db():
    """Provide an isolated in-memory SQLite database per test."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestingSessionLocal
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture
async def client(test_db):
    """Async test client backed by the FastAPI app."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.mark.anyio
async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.headers.get("x-content-type-options") == "nosniff"
    assert resp.headers.get("x-frame-options") == "SAMEORIGIN"
    data = resp.json()
    assert data["status"] == "ok"
    assert data["version"] == "2.0.0"
    assert "ai_configured" in data
    assert "frontend_served" in data
    assert "timestamp" in data


@pytest.mark.anyio
async def test_all_endpoints_end_to_end(client):
    # ── 1. Workspaces CRUD ────────────────────────────────
    ws_resp = await client.post("/api/workspace/", json={"name": "demo-project"})
    assert ws_resp.status_code == 200
    ws_id = ws_resp.json()["id"]

    list_resp = await client.get("/api/workspace/")
    assert list_resp.status_code == 200
    assert any(w["id"] == ws_id for w in list_resp.json())

    # Reject path traversal
    bad_upload = await client.post(
        f"/api/workspace/{ws_id}/files",
        json={"files": [{"file_path": "../secret.py", "content": "x=1", "language": "python"}]},
    )
    assert bad_upload.status_code == 400

    files = [
        {
            "file_path": "src/helper.py",
            "content": "API_KEY = 'hardcoded_secret_123456'\ndef greet(name):\n    return f'Hello {name}'\n",
            "language": "python",
        },
        {
            "file_path": "src/main.py",
            "content": "from fastapi import APIRouter\nfrom helper import greet\n\nrouter = APIRouter()\n\n@router.get('/hello')\ndef run():\n    return greet('world')\n",
            "language": "python",
        },
        {
            "file_path": "src/App.tsx",
            "content": "import React from 'react';\nexport function App() { return <div>Hi</div>; }\n",
            "language": "tsx",
        },
        {
            "file_path": "requirements.txt",
            "content": "fastapi>=0.115.0\nuvicorn==0.34.0\n",
            "language": "plaintext",
        },
    ]
    upload_resp = await client.post(f"/api/workspace/{ws_id}/files", json={"files": files})
    assert upload_resp.status_code == 200

    tree_resp = await client.get(f"/api/workspace/{ws_id}/tree")
    assert tree_resp.status_code == 200
    assert tree_resp.json()["name"] == "demo-project"

    # ── 2. Analysis endpoints ─────────────────────────────
    idx_resp = await client.post(f"/api/analysis/{ws_id}/index")
    assert idx_resp.status_code == 200

    search_resp = await client.post(f"/api/analysis/{ws_id}/search", json={"query": "greet"})
    assert search_resp.status_code == 200
    assert any(r["entity_name"] == "greet" for r in search_resp.json())

    file_search = await client.post(f"/api/analysis/{ws_id}/search", json={"query": "App.tsx"})
    assert file_search.status_code == 200
    assert any(r["file_path"] == "src/App.tsx" for r in file_search.json())

    deps = await client.get(f"/api/analysis/{ws_id}/dependencies")
    assert deps.status_code == 200
    assert any(
        e["source"] == "src/main.py" and e["target"] == "src/helper.py"
        for e in deps.json()["edges"]
    )

    cycles = await client.get(f"/api/analysis/{ws_id}/cycles")
    assert cycles.status_code == 200
    assert cycles.json()["cycles"] == []

    impact = await client.get(f"/api/analysis/{ws_id}/impact", params={"file_path": "src/helper.py"})
    assert impact.status_code == 200
    assert "src/main.py" in impact.json()["impacted_files"]

    health = await client.get(f"/api/analysis/{ws_id}/health")
    assert health.status_code == 200
    assert health.json()["file_count"] == 4

    sec = await client.post(f"/api/analysis/{ws_id}/security")
    assert sec.status_code == 200
    assert "vulnerabilities" in sec.json()

    pkg = await client.get(f"/api/analysis/{ws_id}/package-intel")
    assert pkg.status_code == 200
    assert len(pkg.json()["insights"]) >= 1

    api_exp = await client.get(f"/api/analysis/{ws_id}/api-explorer")
    assert api_exp.status_code == 200
    assert any(ep["path"] == "/hello" for ep in api_exp.json()["endpoints"])

    arch = await client.get(f"/api/analysis/{ws_id}/architecture")
    assert arch.status_code == 200
    assert arch.json()["score"] in {"A", "B", "C", "D", "F"}

    # Missing workspace returns 404
    assert (await client.get("/api/analysis/999999/health")).status_code == 404

    # ── 3. Flowchart, Project Analyze & Debug ─────────────
    flow_resp = await client.post(
        "/api/flowchart/generate",
        json={"code": "export function App() { return <div>Hi</div>; }", "language": "tsx"},
    )
    assert flow_resp.status_code == 200
    assert "graph TD" in flow_resp.json()["mermaidCode"]

    proj_resp = await client.post(
        "/api/project/analyze",
        json={
            "projectTree": {
                "id": "root",
                "name": "root",
                "type": "folder",
                "path": "",
                "children": [
                    {
                        "id": "1",
                        "name": "helper.py",
                        "type": "file",
                        "language": "python",
                        "path": "helper.py",
                        "code": "def foo():\n    return 1\n",
                    }
                ],
            }
        },
    )
    assert proj_resp.status_code == 200
    assert proj_resp.json()["tree"]["children"][0]["mermaidDiagram"].startswith("graph TD")

    dbg_py = await client.post(
        "/api/debug/explain",
        json={"code": "x = [1, 2]\nprint(x[5])", "language": "python"},
    )
    assert dbg_py.status_code == 200
    assert dbg_py.json()["explanation"]

    dbg_ts = await client.post(
        "/api/debug/explain",
        json={"code": "const x: number = 1;", "language": "typescript"},
    )
    assert dbg_ts.status_code == 200
    assert dbg_ts.json()["explanation"]

    # ── 4. History endpoints ──────────────────────────────
    hp_post = await client.post("/api/history/projects", json={"name": "Sample", "description": "desc"})
    assert hp_post.status_code == 200
    hp_get = await client.get("/api/history/projects")
    assert hp_get.status_code == 200
    assert len(hp_get.json()) == 1

    hd_post = await client.post(
        "/api/history/debugs",
        json={"code_snippet": "x=1", "language": "python", "explanation": "ok"},
    )
    assert hd_post.status_code == 200
    hd_get = await client.get("/api/history/debugs")
    assert hd_get.status_code == 200
    assert len(hd_get.json()) == 1

    # ── 5. Chat endpoints ─────────────────────────────────
    chat_ref = await client.post(
        "/api/chat/refactor",
        json={"code": "def f(): return 1", "language": "python", "prompt": "Add docstring"},
    )
    assert chat_ref.status_code == 200
    assert "refactoredCode" in chat_ref.json()

    chat_global = await client.post(
        "/api/chat/global",
        json={"workspace_id": ws_id, "prompt": "Where is greet defined?"},
    )
    assert chat_global.status_code == 200
    assert isinstance(chat_global.json()["answer"], str)

    for ep in ("tests", "docs", "cleanup"):
        r = await client.post(
            f"/api/chat/{ep}",
            json={
                "workspace_id": ws_id,
                "code": "def greet(name): return name",
                "language": "python",
                "file_path": "src/helper.py",
            },
        )
        assert r.status_code == 200
        assert "patches" in r.json()

    # ── 6. Refactor & Snapshots ───────────────────────────
    suggest_resp = await client.post(
        "/api/refactor/suggest",
        json={"workspace_id": ws_id, "prompt": "Add type hints", "active_file": "src/helper.py"},
    )
    assert suggest_resp.status_code == 200

    apply_resp = await client.post(
        "/api/refactor/apply",
        json={
            "workspace_id": ws_id,
            "patches": [{"file_path": "src/helper.py", "new_content": "def greet(name):\n    return name\n"}],
            "description": "Simplify greet",
        },
    )
    assert apply_resp.status_code == 200
    snap_id = apply_resp.json()["snapshot_id"]

    snaps_resp = await client.get(f"/api/refactor/snapshots/{ws_id}")
    assert snaps_resp.status_code == 200
    assert len(snaps_resp.json()) == 1

    rb_resp = await client.post(f"/api/refactor/rollback/{snap_id}")
    assert rb_resp.status_code == 200

    # ── 7. Delete workspace ───────────────────────────────
    del_resp = await client.delete(f"/api/workspace/{ws_id}")
    assert del_resp.status_code == 200
    assert (await client.get(f"/api/workspace/{ws_id}/tree")).status_code == 404


@pytest.mark.anyio
async def test_live_analyze_ast_cache_and_sandbox(client):
    sample_py = (
        "def check_voting_eligibility(age, has_id):\n"
        "    if age >= 18:\n"
        "        if has_id:\n"
        "            status = 'Eligible to vote'\n"
        "            return status\n"
        "        else:\n"
        "            status = 'Missing ID'\n"
        "            return status\n"
        "    else:\n"
        "        status = 'Too young'\n"
        "        return status\n"
    )

    first = await client.post(
        "/api/live/analyze",
        json={"code": sample_py, "language": "python", "include_ai": True},
    )
    assert first.status_code == 200
    d1 = first.json()
    assert d1["cached"] is False
    assert d1["cache_ttl_seconds"] == 300
    assert "graph TD" in d1["mermaidCode"]
    assert "If age >= 18" in d1["mermaidCode"]
    assert d1["astStats"]["functions"] == 1
    assert d1["astStats"]["branches"] == 2
    assert d1["astStats"]["returns"] == 3
    assert d1["explanation"]

    # Second identical call hits TTLCache
    second = await client.post(
        "/api/live/analyze",
        json={"code": sample_py, "language": "python", "include_ai": True},
    )
    assert second.status_code == 200
    assert second.json()["cached"] is True

    # Loop AST coverage (For + While + SyntaxError)
    loop_res = await client.post(
        "/api/live/analyze",
        json={
            "code": "total = 0\nfor i in range(3):\n    total += i\nwhile total > 0:\n    total -= 1\n",
            "language": "python",
            "include_ai": False,
        },
    )
    assert loop_res.status_code == 200
    assert loop_res.json()["astStats"]["loops"] == 2

    syn_res = await client.post(
        "/api/live/analyze",
        json={"code": "def broken(:\n    pass", "language": "python", "include_ai": False},
    )
    assert syn_res.status_code == 200
    assert syn_res.json()["syntaxError"] is not None

    # Sandbox execution with stdin test_input
    run_res = await client.post(
        "/api/live/run",
        json={
            "code": "n = int(input())\nprint('Even' if n % 2 == 0 else 'Odd')",
            "language": "python",
            "test_input": "14\n",
        },
    )
    assert run_res.status_code == 200
    assert run_res.json()["returncode"] == 0
    assert "Even" in run_res.json()["stdout"]


@pytest.mark.anyio
async def test_production_system_and_spa_guards(client):
    from app.config import get_effective_gemini_key, set_gemini_api_key
    from app.utils.ai_client import reset_ai_client

    # Unknown API routes must return 404 JSON, never HTML SPA fallback
    missing_api = await client.get("/api/nonexistent/route")
    assert missing_api.status_code == 404
    assert missing_api.json()["detail"] == "API endpoint not found."

    # AI status endpoint never leaks raw keys
    orig_key = get_effective_gemini_key()
    try:
        st_resp = await client.get("/api/system/ai-status")
        assert st_resp.status_code == 200
        assert "status" in st_resp.json()

        upd = await client.post(
            "/api/system/ai-key",
            json={"api_key": "AIzaTestKeyForUnitTest1234", "persist": False, "verify": False},
        )
        assert upd.status_code == 200
        body = upd.json()
        assert body["configured"] is True
        assert "AIzaTestKeyForUnitTest1234" not in str(body)
        assert body["key_preview"] == "AIza••••1234"
    finally:
        set_gemini_api_key(orig_key, persist=False)
        reset_ai_client()

    # Contact & Service Feedback endpoints persist cleanly in SQLite
    bad_contact = await client.post(
        "/api/system/contact",
        json={"name": "Alex", "email": "not-an-email", "message": "Hello there"},
    )
    assert bad_contact.status_code == 400

    contact_resp = await client.post(
        "/api/system/contact",
        json={
            "name": "Alex Rivera",
            "email": "alex@cognivis.dev",
            "organization": "Cognivis Lab",
            "message": "Interested in integrating AST visualizations into our coursework.",
        },
    )
    assert contact_resp.status_code == 200
    assert contact_resp.json()["status"] == "received"

    fb_resp = await client.post(
        "/api/system/feedback",
        json={
            "name": "Evaluator",
            "rating": 5,
            "category": "Live Code Studio",
            "comment": "Clean AST flowcharts and fast offline debugger.",
        },
    )
    assert fb_resp.status_code == 200
    assert fb_resp.json()["rating"] == 5

    fb_list = await client.get("/api/system/feedback")
    assert fb_list.status_code == 200
    assert fb_list.json()["total"] == 1
    assert fb_list.json()["average_rating"] == 5.0
