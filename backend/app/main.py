# ──────────────────────────────────────────────────────────
#  main.py  –  FastAPI application entry point
#  Dev:   uvicorn app.main:app --reload --port 5000
#  Prod:  uvicorn app.main:app --host 0.0.0.0 --port 5000
# ──────────────────────────────────────────────────────────

from contextlib import asynccontextmanager
from datetime import datetime, timezone
import logging
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import settings
from app.database import Base, engine
from app.middleware.logger import LoggerMiddleware
from app.models import db_models  # noqa: F401
from app.routers import (
    analysis,
    chat,
    debug,
    flowchart_router,
    history,
    live,
    project,
    refactor,
    system,
    workspace,
)
from app.utils.ai_client import get_ai_status

logger = logging.getLogger(__name__)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"
FRONTEND_ASSETS_DIR = FRONTEND_DIST_DIR / "assets"
FRONTEND_INDEX_FILE = FRONTEND_DIST_DIR / "index.html"


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach standard baseline HTTP security headers to all responses."""

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault(
            "Permissions-Policy",
            "camera=(), microphone=(), geolocation=()",
        )
        return response


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


# ── App Instance ──────────────────────────────────────────
app = FastAPI(
    title="Vibe-To-Code Logic Visualizer API",
    description="AI-Powered Programming Logic Visualisation and Intelligent Debugging Assistant — provides AST code analysis, Mermaid logic flowcharts, dependency graphs, RAG search, and AI-powered debugging.",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── Middleware ────────────────────────────────────────────
app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(LoggerMiddleware)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error processing %s %s", request.method, request.url.path)
    detail = str(exc) if settings.debug else "Internal server error."
    return JSONResponse(status_code=500, content={"detail": detail})


# ── API Routes ────────────────────────────────────────────
app.include_router(project.router,          prefix="/api/project",   tags=["Project Analysis"])
app.include_router(flowchart_router.router, prefix="/api/flowchart", tags=["Flowchart"])
app.include_router(debug.router,            prefix="/api/debug",     tags=["Debug"])
app.include_router(history.router,          prefix="/api/history",   tags=["History"])
app.include_router(chat.router,             prefix="/api/chat",      tags=["Chat"])
app.include_router(workspace.router,        prefix="/api/workspace", tags=["Workspace"])
app.include_router(analysis.router,         prefix="/api/analysis",  tags=["Analysis"])
app.include_router(refactor.router,         prefix="/api/refactor",  tags=["Refactor"])
app.include_router(live.router,             prefix="/api/live",      tags=["Live Studio"])
app.include_router(system.router,           prefix="/api/system",    tags=["System"])


# ── Health Check ──────────────────────────────────────────
@app.get("/health", tags=["System"])
async def health_check():
    """Returns server health, frontend bundle availability, and AI configuration status."""
    ai_status = get_ai_status()
    return {
        "status": "ok",
        "version": app.version,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ai_configured": ai_status["configured"],
        "ai_status": ai_status["status"],
        "ai_key_preview": ai_status["key_preview"],
        "frontend_served": bool(settings.serve_frontend and FRONTEND_INDEX_FILE.exists()),
    }


# ── Production Frontend Serving (Single-Origin SPA) ───────
if FRONTEND_ASSETS_DIR.exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_ASSETS_DIR)), name="frontend-assets")


@app.get("/{full_path:path}", include_in_schema=False)
async def serve_spa(full_path: str):
    """Serve pre-built Vite production assets when available, without masking /api errors."""
    if full_path.startswith("api/") or full_path == "api":
        raise HTTPException(status_code=404, detail="API endpoint not found.")

    if not settings.serve_frontend or not FRONTEND_INDEX_FILE.exists():
        raise HTTPException(
            status_code=404,
            detail="Frontend production bundle not found. Run 'npm run build' in frontend/.",
        )

    if full_path:
        dist_root = FRONTEND_DIST_DIR.resolve()
        candidate = (dist_root / full_path).resolve()
        if str(candidate).startswith(str(dist_root)) and candidate.is_file():
            return FileResponse(candidate)

    return FileResponse(FRONTEND_INDEX_FILE)
