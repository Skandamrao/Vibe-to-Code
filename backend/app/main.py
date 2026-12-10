# ──────────────────────────────────────────────────────────
#  main.py  –  FastAPI application entry point
#  Run:  uvicorn app.main:app --reload --port 5000
# ──────────────────────────────────────────────────────────

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from contextlib import asynccontextmanager

from app.config import settings
from app.routers import project, debug, history, chat, workspace, analysis, refactor, live
from app.routers import flowchart_router
from app.middleware.logger import LoggerMiddleware
from app.database import engine, Base
from app.models import db_models  # noqa: F401

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB tables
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

# ── CORS ──────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Custom Middleware ─────────────────────────────────────
app.add_middleware(LoggerMiddleware)

# ── Routes ────────────────────────────────────────────────
app.include_router(project.router,           prefix="/api/project",   tags=["Project Analysis"])
app.include_router(flowchart_router.router,  prefix="/api/flowchart", tags=["Flowchart"])
app.include_router(debug.router,             prefix="/api/debug",     tags=["Debug"])
app.include_router(history.router,           prefix="/api/history",   tags=["History"])
app.include_router(chat.router,              prefix="/api/chat",      tags=["Chat"])
app.include_router(workspace.router,         prefix="/api/workspace", tags=["Workspace"])
app.include_router(analysis.router,          prefix="/api/analysis",  tags=["Analysis"])
app.include_router(refactor.router,          prefix="/api/refactor",  tags=["Refactor"])
app.include_router(live.router,              prefix="/api/live",      tags=["Live Studio"])


# ── Health Check ──────────────────────────────────────────
@app.get("/health", tags=["System"])
async def health_check():
    """Returns server health status."""
    from datetime import datetime, timezone

    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}
