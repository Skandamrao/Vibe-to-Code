# ──────────────────────────────────────────────────────────
#  live.py  –  Live Split-Screen Analysis & Sandbox Execution
# ──────────────────────────────────────────────────────────

import asyncio
import time
from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config import settings
from app.services.live_analyzer import analyze_live
from app.services.sandbox import run_code

router = APIRouter()


class LiveAnalyzeRequest(BaseModel):
    code: str = Field(..., max_length=20000)
    language: str = Field(default="python", min_length=1, max_length=50)
    include_ai: bool = True
    run_sandbox: bool = False
    test_input: str = ""


class LiveAnalyzeResponse(BaseModel):
    mermaidCode: str
    summary: str
    explanation: str
    astStats: dict
    syntaxError: Optional[dict] = None
    cached: bool = False
    cache_ttl_seconds: int = 300
    execution: Optional[dict] = None
    duration_ms: float = 0.0


class SandboxRunRequest(BaseModel):
    code: str = Field(..., max_length=20000)
    language: str = Field(default="python", min_length=1, max_length=50)
    test_input: str = ""


class SandboxRunResponse(BaseModel):
    stdout: str
    stderr: str
    returncode: int
    timed_out: bool
    duration_ms: float


@router.post("/analyze", response_model=LiveAnalyzeResponse)
async def live_analyze(req: LiveAnalyzeRequest):
    """
    Concurrently generate an AST-based Mermaid flowchart and plain-English explanation
    with 300s TTLCache caching and optional sandbox execution.
    """
    if len(req.code) > settings.max_code_length:
        raise HTTPException(
            status_code=400,
            detail=f"Code exceeds max length of {settings.max_code_length} characters.",
        )

    return await analyze_live(
        code=req.code,
        language=req.language,
        include_ai=req.include_ai,
        run_sandbox=req.run_sandbox,
        test_input=req.test_input,
    )


@router.post("/run", response_model=SandboxRunResponse)
async def live_run_sandbox(req: SandboxRunRequest):
    """Execute Python or C++ code in the timeout-protected sandbox."""
    if len(req.code) > settings.max_code_length:
        raise HTTPException(
            status_code=400,
            detail=f"Code exceeds max length of {settings.max_code_length} characters.",
        )

    t0 = time.perf_counter()
    res = await asyncio.to_thread(run_code, req.code, req.language.lower().strip(), req.test_input)
    res["duration_ms"] = round((time.perf_counter() - t0) * 1000, 2)
    return res
