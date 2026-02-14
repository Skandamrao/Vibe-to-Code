# ──────────────────────────────────────────────────────────
#  debug.py  –  POST /api/debug/explain
#  Accepts code + error info, runs sandbox + AI analysis.
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.config import settings
from app.services.debugger import explain_error

router = APIRouter()


class DebugRequest(BaseModel):
    code: str = Field(..., max_length=10000)
    language: str = Field(..., pattern=r"^(python|cpp|c\+\+|c|javascript|other)$")
    selectedLine: int | None = None
    errorMessage: str | None = None
    testInput: str | None = None


class DebugResponse(BaseModel):
    explanation: str
    fixSuggestion: str = ""
    concept: str = ""
    stdout: str = ""


@router.post("/explain", response_model=DebugResponse)
async def explain(req: DebugRequest):
    """Explain a code error in plain English using AI."""
    if len(req.code) > settings.max_code_length:
        raise HTTPException(
            status_code=400,
            detail=f"Code exceeds max length of {settings.max_code_length} characters.",
        )
    try:
        result = await explain_error(
            code=req.code,
            language=req.language,
            selected_line=req.selectedLine,
            error_message=req.errorMessage,
            test_input=req.testInput,
        )
        return DebugResponse(
            explanation=result.get("explanation", ""),
            fixSuggestion=result.get("fixSuggestion", ""),
            concept=result.get("concept", ""),
            stdout=result.get("stdout", ""),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
