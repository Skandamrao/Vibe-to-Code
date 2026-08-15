# ──────────────────────────────────────────────────────────
#  flowchart_router.py  –  POST /api/flowchart/generate
#  Single-file code → Mermaid diagram endpoint.
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config import settings
from app.services.flowchart import generate_flowchart

router = APIRouter()


class FlowchartRequest(BaseModel):
    code: str = Field(..., max_length=10000)
    language: str = Field(..., pattern=r"^(python|cpp|c\+\+|c|javascript|other)$")


class FlowchartResponse(BaseModel):
    mermaidCode: str
    summary: str


@router.post("/generate", response_model=FlowchartResponse)
async def generate(req: FlowchartRequest):
    """Generate a Mermaid.js flowchart from source code."""
    if len(req.code) > settings.max_code_length:
        raise HTTPException(
            status_code=400,
            detail=f"Code exceeds max length of {settings.max_code_length} characters.",
        )
    try:
        result = await generate_flowchart(req.code, req.language)
        return FlowchartResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
