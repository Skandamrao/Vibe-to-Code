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
    stack_trace: str | None = None
    environment: str | None = None
    expected_behavior: str | None = None
    actual_behavior: str | None = None


class DebugResponse(BaseModel):
    explanation: str
    fixSuggestion: str = ""
    concept: str = ""
    stdout: str = ""
    root_cause: str = ""
    affected_code: str = ""
    confidence: str = ""
    related_files: str = ""
    test_recommendation: str = ""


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
            stack_trace=req.stack_trace,
            environment=req.environment,
            expected_behavior=req.expected_behavior,
            actual_behavior=req.actual_behavior,
        )
        return DebugResponse(
            explanation=result.get("explanation", ""),
            fixSuggestion=result.get("fixSuggestion", ""),
            concept=result.get("concept", ""),
            stdout=result.get("stdout", ""),
            root_cause=result.get("root_cause", ""),
            affected_code=result.get("affected_code", ""),
            confidence=result.get("confidence", ""),
            related_files=result.get("related_files", ""),
            test_recommendation=result.get("test_recommendation", ""),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
