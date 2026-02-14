# ──────────────────────────────────────────────────────────
#  main.py  –  FastAPI application entry point
#  Run:  uvicorn app.main:app --reload --port 5000
# ──────────────────────────────────────────────────────────

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes import example
from app.routers import project, debug
from app.routers import flowchart_router
from app.middleware.logger import LoggerMiddleware

# ── App Instance ──────────────────────────────────────────
app = FastAPI(
    title="Vibe-to-Code Logic Visualizer API",
    description="Backend API for the Vibe-to-Code Map Explorer — provides code analysis, flowchart generation, and AI-powered debug explanations.",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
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
app.include_router(example.router,           prefix="/api/example",   tags=["Example"])
app.include_router(project.router,           prefix="/api/project",   tags=["Project Analysis"])
app.include_router(flowchart_router.router,  prefix="/api/flowchart", tags=["Flowchart"])
app.include_router(debug.router,             prefix="/api/debug",     tags=["Debug"])


# ── Health Check ──────────────────────────────────────────
@app.get("/health", tags=["System"])
async def health_check():
    """Returns server health status."""
    from datetime import datetime, timezone

    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}
