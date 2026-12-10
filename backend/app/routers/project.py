# ──────────────────────────────────────────────────────────
#  project.py  –  POST /api/project/analyze
#  Receives a project tree and enhances each file node with
#  a logic summary and Mermaid diagram.
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.flowchart import generate_flowchart

router = APIRouter()


# ── Request / Response Schemas ────────────────────────────

class FileNode(BaseModel):
    id: str
    name: str
    type: str  # 'folder' | 'file'
    language: str | None = None
    path: str
    description: str | None = None
    code: str | None = None  # source code (optional)
    children: list["FileNode"] | None = None

    # Enhanced fields (populated by backend)
    logicSummary: str | None = None
    mermaidDiagram: str | None = None


class AnalyzeRequest(BaseModel):
    projectTree: FileNode


class AnalyzeResponse(BaseModel):
    tree: FileNode


# ── Route ─────────────────────────────────────────────────

@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_project(req: AnalyzeRequest):
    """
    Walk the tree and enhance each file with flowchart + summary.
    """
    try:
        enhanced = await _enhance_tree(req.projectTree)
        return AnalyzeResponse(tree=enhanced)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def _enhance_tree(node: FileNode) -> FileNode:
    """Recursively enhance file nodes."""
    data = node.model_dump()

    if node.type == "file" and node.code and node.language:
        result = await generate_flowchart(node.code, node.language)
        data["logicSummary"] = result["summary"]
        data["mermaidDiagram"] = result["mermaidCode"]

    if node.children:
        data["children"] = [await _enhance_tree(child) for child in node.children]

    return FileNode(**data)
