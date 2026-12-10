# ──────────────────────────────────────────────────────────
#  chat.py  –  POST /api/chat/refactor
#  Uses Gemini AI to refactor code based on a prompt.
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import Optional, List
from sqlalchemy.orm import Session
import os

from app.config import settings
from app.utils.ai_client import chat
from app.services.rag_engine import retrieve_context
from app.database import get_db

router = APIRouter()


class RefactorRequest(BaseModel):
    code: str = Field(..., max_length=10000)
    language: str
    prompt: str = Field(..., max_length=1000)


class RefactorResponse(BaseModel):
    refactoredCode: str
    explanation: str


SYSTEM_PROMPT = """
You are an expert software engineer.
Your task is to refactor, optimize, or modify the provided source code based on the user's prompt.
You must return a JSON object with two fields:
1. `refactoredCode`: The modified code in its entirety. Do NOT use markdown code blocks like ```python, just return the raw string.
2. `explanation`: A concise explanation of what you changed and why.

Only return valid JSON. Do not return any other text.
"""


@router.post("/refactor", response_model=RefactorResponse)
async def refactor_code(req: RefactorRequest):
    """Refactor code using AI."""
    if len(req.code) > settings.max_code_length:
        raise HTTPException(
            status_code=400,
            detail=f"Code exceeds max length of {settings.max_code_length} characters.",
        )
        
    user_prompt = f"Language: {req.language}\nPrompt: {req.prompt}\n\nCode:\n{req.code}"

    try:
        response = await chat(
            system_prompt=SYSTEM_PROMPT,
            user_prompt=user_prompt,
            model="gemini-2.0-flash",
            temperature=0.2,
            json_mode=True
        )

        if isinstance(response, dict):
            if "raw" in response:
                raise ValueError(f"Failed to parse JSON from AI: {response['raw'][:50]}...")
            if "_mock" in response:
                return RefactorResponse(
                    refactoredCode=req.code,
                    explanation="Missing Gemini API Key. Cannot refactor."
                )
            
            return RefactorResponse(
                refactoredCode=response.get("refactoredCode", req.code),
                explanation=response.get("explanation", "Refactoring completed.")
            )
            
        raise ValueError("Unexpected AI response format.")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── Global Chat (Feature 23 - RAG) ────────────────────────
class GlobalChatRequest(BaseModel):
    workspace_id: int
    prompt: str
    active_file: Optional[str] = None
    active_code: Optional[str] = None


class GlobalChatResponse(BaseModel):
    answer: str
    context_files: List[str]


@router.post("/global", response_model=GlobalChatResponse)
async def global_chat(req: GlobalChatRequest, db: Session = Depends(get_db)):
    """Context-aware global chat using RAG."""
    # Retrieve relevant codebase chunks
    relevant_chunks = retrieve_context(req.workspace_id, req.prompt, db, top_k=5)
    
    context_str = ""
    context_files = set()
    for i, chunk in enumerate(relevant_chunks):
        context_str += f"\n--- Context {i+1} from {chunk.file_path} ---\n{chunk.content}\n"
        context_files.add(chunk.file_path)
        
    active_context = ""
    if req.active_file and req.active_code:
        active_context = f"\n\n--- Active File Context: {req.active_file} ---\n{req.active_code[:2000]}...\n"

    system_prompt = f"""
    You are an expert Principal Software Architect analyzing a codebase.
    The user is asking a question about their project.
    
    Here is the semantic search context from the codebase:
    {context_str}
    {active_context}
    
    Answer the user's question clearly and accurately based on the provided codebase context. 
    If the answer isn't in the context, say so, but do your best to infer from the code provided.
    Use Markdown.
    """
    
    try:
        response_text = await chat(
            system_prompt=system_prompt,
            user_prompt=req.prompt,
            model="gemini-2.0-flash",
            temperature=0.5,
            json_mode=False
        )
        if isinstance(response_text, dict):
            base_msg = response_text.get("explanation") or response_text.get("raw") or str(response_text)
            if relevant_chunks:
                snippets = "\n\n".join(
                    f"**{chunk.file_path}**\n```\n{chunk.content[:400].strip()}\n```"
                    for chunk in relevant_chunks[:3]
                )
                answer = f"{base_msg}\n\n### Top Matching Context\n{snippets}"
            else:
                answer = base_msg
        else:
            answer = str(response_text)
        return {"answer": answer, "context_files": list(context_files)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ── Tier 4 AI Tools ────────────────────────────────────────

class AIToolRequest(BaseModel):
    workspace_id: int
    code: str
    language: str
    file_path: str

class FilePatch(BaseModel):
    file_path: str
    new_content: str

class AIToolResponse(BaseModel):
    explanation: str
    patches: List[FilePatch]

async def run_ai_tool(req: AIToolRequest, system_prompt: str) -> AIToolResponse:
    try:
        result = await chat(
            system_prompt=system_prompt,
            user_prompt=f"File: {req.file_path}\nLanguage: {req.language}\nCode:\n{req.code}",
            model="gemini-2.0-flash",
            temperature=0.2,
            json_mode=True
        )
        if isinstance(result, dict):
            if "patches" in result:
                return AIToolResponse(
                    explanation=result.get("explanation", "Completed."),
                    patches=result.get("patches", []),
                )
            if "_mock" in result:
                return AIToolResponse(
                    explanation=result.get("explanation", "AI service unavailable. Configure a valid GEMINI_API_KEY."),
                    patches=[],
                )
        raise ValueError("Invalid AI response format.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/tests", response_model=AIToolResponse)
async def generate_tests(req: AIToolRequest):
    """Generate unit tests for the provided code."""
    base, ext = os.path.splitext(req.file_path)
    test_path = f"{base}_test{ext}" if ext else f"{req.file_path}_test"
    system_prompt = f"""
    You are an expert QA Engineer. Generate comprehensive unit tests for this code.
    If testing frameworks are needed, assume standard ones (e.g., pytest for Python, Jest for JS).
    Return a JSON object:
    {{
        "explanation": "Brief description of the tests generated.",
        "patches": [
            {{
                "file_path": "{test_path}",
                "new_content": "Complete test file source code."
            }}
        ]
    }}
    """
    return await run_ai_tool(req, system_prompt)

@router.post("/docs", response_model=AIToolResponse)
async def generate_docs(req: AIToolRequest):
    """Generate inline documentation (docstrings/JSDoc) for the provided code."""
    system_prompt = f"""
    You are an expert Technical Writer. Add professional inline documentation to this code.
    Use JSDoc for JS/TS, Docstrings for Python, etc.
    Return a JSON object:
    {{
        "explanation": "Brief description of documentation added.",
        "patches": [
            {{
                "file_path": "{req.file_path}",
                "new_content": "The completely documented source code."
            }}
        ]
    }}
    """
    return await run_ai_tool(req, system_prompt)

@router.post("/cleanup", response_model=AIToolResponse)
async def generate_cleanup(req: AIToolRequest):
    """Refactor code to clean it up (linting, dead code removal, optimization)."""
    system_prompt = f"""
    You are an expert Software Engineer. Clean up this code by applying best practices,
    removing dead code, formatting correctly, and optimizing.
    Return a JSON object:
    {{
        "explanation": "Brief description of the cleanups performed.",
        "patches": [
            {{
                "file_path": "{req.file_path}",
                "new_content": "The completely cleaned-up source code."
            }}
        ]
    }}
    """
    return await run_ai_tool(req, system_prompt)

