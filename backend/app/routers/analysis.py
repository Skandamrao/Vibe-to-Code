# ──────────────────────────────────────────────────────────
#  analysis.py  –  Codebase Analysis and Search
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from typing import List, Dict, Optional

from app.database import get_db
from app.models.db_models import WorkspaceFile, FileIndex, Workspace
from app.services.ast_parser import parse_code
from app.services.rag_engine import build_rag_index
from app.utils.ai_client import chat
import json

router = APIRouter()

class SearchQuery(BaseModel):
    query: str

class SearchResult(BaseModel):
    file_path: str
    entity_type: str
    entity_name: str

class DependencyEdge(BaseModel):
    source: str
    target: str

class DependencyGraph(BaseModel):
    nodes: List[str]
    edges: List[DependencyEdge]

@router.post("/{workspace_id}/index")
def index_workspace(workspace_id: int, db: Session = Depends(get_db)):
    """Parse all files in a workspace and populate the FileIndex."""
    # Clear existing index
    db.query(FileIndex).filter(FileIndex.workspace_id == workspace_id).delete()
    
    files = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id).all()
    count = 0
    for f in files:
        if not f.language or not f.content:
            continue
            
        result = parse_code(f.content, f.language)
        
        for imp in result.imports:
            db.add(FileIndex(workspace_id=workspace_id, file_path=f.file_path, entity_type="import", entity_name=imp))
            count += 1
            
        for cls in result.classes:
            db.add(FileIndex(workspace_id=workspace_id, file_path=f.file_path, entity_type="class", entity_name=cls))
            count += 1
            
        for func in result.functions:
            db.add(FileIndex(workspace_id=workspace_id, file_path=f.file_path, entity_type="function", entity_name=func))
            count += 1
            
    db.commit()
    
    # Also build the RAG embeddings
    try:
        build_rag_index(workspace_id, db)
    except Exception as e:
        print(f"Failed to build RAG index: {e}")
        
    return {"message": f"Successfully indexed {count} AST entities and generated RAG embeddings."}

@router.post("/{workspace_id}/search", response_model=List[SearchResult])
def search_codebase(workspace_id: int, q: SearchQuery, db: Session = Depends(get_db)):
    """Search for functions, classes, or imports across the workspace."""
    results = db.query(FileIndex).filter(
        FileIndex.workspace_id == workspace_id,
        FileIndex.entity_name.ilike(f"%{q.query}%")
    ).limit(50).all()
    
    return [
        SearchResult(file_path=r.file_path, entity_type=r.entity_type, entity_name=r.entity_name)
        for r in results
    ]

@router.get("/{workspace_id}/dependencies", response_model=DependencyGraph)
def get_dependencies(workspace_id: int, db: Session = Depends(get_db)):
    """Generate a high-level file dependency graph based on AST imports."""
    files = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id).all()
    file_paths = {f.file_path for f in files}
    
    edges = []
    
    # Very basic resolution: If an import string contains a file name (without extension), link them
    for f in files:
        imports = db.query(FileIndex).filter(
            FileIndex.workspace_id == workspace_id,
            FileIndex.file_path == f.file_path,
            FileIndex.entity_type == "import"
        ).all()
        
        for imp in imports:
            imp_text = imp.entity_name.lower()
            # Naive resolution: check if any other file path is mentioned in the import statement
            for target_path in file_paths:
                if target_path == f.file_path:
                    continue
                # Extract filename without extension to check
                import_name = target_path.split("/")[-1].split(".")[0].lower()
                if import_name in imp_text:
                    edges.append(DependencyEdge(source=f.file_path, target=target_path))
                    break # Link established
                    
    # Deduplicate edges
    unique_edges = []
    seen = set()
    for e in edges:
        tup = (e.source, e.target)
        if tup not in seen:
            seen.add(tup)
            unique_edges.append(e)

    return DependencyGraph(
        nodes=list(file_paths),
        edges=unique_edges
    )

@router.get("/{workspace_id}/health")
def get_workspace_health(workspace_id: int, db: Session = Depends(get_db)):
    """Calculate overall code health metrics."""
    files = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id).all()
    
    total_loc = 0
    total_complexity = 0
    file_count = 0
    
    for f in files:
        if not f.content:
            continue
        # We parse on the fly for health metrics
        res = parse_code(f.content, f.language or "python")
        total_loc += res.loc
        total_complexity += res.complexity
        file_count += 1
        
    avg_complexity = round(total_complexity / file_count, 2) if file_count > 0 else 0
    
    # Simple Tech Debt score proxy (0-100), higher is worse
    tech_debt = min(100, int((avg_complexity * 2) + (total_loc / 1000)))
    
    return {
        "total_loc": total_loc,
        "avg_complexity": avg_complexity,
        "tech_debt_score": tech_debt,
        "file_count": file_count
    }

@router.get("/{workspace_id}/cycles")
def get_circular_dependencies(workspace_id: int, db: Session = Depends(get_db)):
    """Detect circular dependencies in the workspace."""
    graph_data = get_dependencies(workspace_id, db)
    
    adj = {node: [] for node in graph_data.nodes}
    for edge in graph_data.edges:
        adj[edge.source].append(edge.target)
        
    visited = set()
    rec_stack = set()
    cycles = []
    
    def dfs(node, path):
        visited.add(node)
        rec_stack.add(node)
        path.append(node)
        
        for neighbor in adj.get(node, []):
            if neighbor not in visited:
                dfs(neighbor, path)
            elif neighbor in rec_stack:
                # Cycle found
                cycle_start_idx = path.index(neighbor)
                cycle = path[cycle_start_idx:]
                # Add to cycles if not already there (normalized)
                normalized_cycle = sorted(cycle)
                if not any(sorted(c) == normalized_cycle for c in cycles):
                    cycles.append(cycle)
                    
        rec_stack.remove(node)
        path.pop()
        
    for node in graph_data.nodes:
        if node not in visited:
            dfs(node, [])
            
    return {"cycles": cycles}

@router.get("/{workspace_id}/impact")
def get_impact_analysis(workspace_id: int, file_path: str, db: Session = Depends(get_db)):
    """Find all files that transitively depend on the given file_path."""
    graph_data = get_dependencies(workspace_id, db)
    
    # We want upstream dependencies: Who imports file_path?
    # So we reverse the edges: target -> source
    adj = {node: [] for node in graph_data.nodes}
    for edge in graph_data.edges:
        adj[edge.target].append(edge.source)
        
    if file_path not in adj:
        return {"impacted_files": []}
        
    impacted = set()
    queue = [file_path]
    
    while queue:
        curr = queue.pop(0)
        for neighbor in adj.get(curr, []):
            if neighbor not in impacted and neighbor != file_path:
                impacted.add(neighbor)
                queue.append(neighbor)
                
    return {"impacted_files": list(impacted)}

class SecurityScanRequest(BaseModel):
    file_paths: Optional[List[str]] = None

@router.post("/{workspace_id}/security")
async def run_security_scan(workspace_id: int, req: SecurityScanRequest = None, db: Session = Depends(get_db)):
    """Run an AI security scan on the workspace or specific files."""
    query = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id)
    if req and req.file_paths:
        query = query.filter(WorkspaceFile.file_path.in_(req.file_paths))
    
    # Limit to top 10 files if no specific paths provided to avoid context window explosion
    files = query.limit(10).all()
    
    if not files:
        return {"vulnerabilities": [], "summary": "No code found to scan."}
        
    prompt_context = ""
    for f in files:
        prompt_context += f"--- {f.file_path} ---\n{f.content[:2000]}\n\n"
        
    system_prompt = "You are a senior security engineer. Analyze the provided code for security vulnerabilities (e.g. XSS, SQLi, secrets in code, logic flaws). Return a JSON object with 'vulnerabilities' (list of objects with 'file', 'severity', 'description', 'remediation') and 'summary' (overall string)."
    
    user_prompt = f"Scan these files:\n\n{prompt_context}"
    
    result = await chat(system_prompt, user_prompt, model="gemini-2.0-flash", json_mode=True)
    
    # Fallback to empty if AI fails to return correct format
    if not isinstance(result, dict) or "vulnerabilities" not in result:
        return {"vulnerabilities": [], "summary": "Security scan completed, but no structured vulnerabilities were found or AI failed."}
        
    return result

@router.get("/{workspace_id}/package-intel")
async def get_package_intel(workspace_id: int, db: Session = Depends(get_db)):
    """Provide AI intelligence on dependencies (package.json, requirements.txt)."""
    files = db.query(WorkspaceFile).filter(
        WorkspaceFile.workspace_id == workspace_id,
        or_(
            WorkspaceFile.file_path.ilike("%package.json%"),
            WorkspaceFile.file_path.ilike("%requirements.txt%")
        )
    ).all()
    
    if not files:
        return {"insights": [], "summary": "No dependency files (package.json, requirements.txt) found in the workspace."}
        
    prompt_context = ""
    for f in files:
        prompt_context += f"--- {f.file_path} ---\n{f.content[:5000]}\n\n"
        
    system_prompt = "You are a DevOps and Dependency Intelligence expert. Analyze the provided dependency files. Identify outdated packages, known CVEs, or general best practice warnings. Return a JSON object with 'insights' (list of objects with 'package', 'type' (e.g., 'security', 'outdated'), 'description') and 'summary' (string)."
    
    user_prompt = f"Analyze these dependency files:\n\n{prompt_context}"
    
    result = await chat(system_prompt, user_prompt, model="gemini-2.0-flash", json_mode=True)
    
    if not isinstance(result, dict) or "insights" not in result:
        return {"insights": [], "summary": "Failed to analyze dependencies."}
        
    return result

@router.get("/{workspace_id}/api-explorer")
async def get_api_explorer(workspace_id: int, db: Session = Depends(get_db)):
    """Extract and document all REST APIs in the workspace."""
    files = db.query(WorkspaceFile).filter(
        WorkspaceFile.workspace_id == workspace_id,
        or_(
            WorkspaceFile.file_path.ilike("%router%"),
            WorkspaceFile.file_path.ilike("%controller%"),
            WorkspaceFile.file_path.ilike("%app.py%"),
            WorkspaceFile.file_path.ilike("%main.py%"),
            WorkspaceFile.file_path.ilike("%api%"),
        )
    ).limit(15).all()
    
    if not files:
        return {"endpoints": [], "summary": "No API routing files found."}
        
    prompt_context = ""
    for f in files:
        prompt_context += f"--- {f.file_path} ---\n{f.content[:3000]}\n\n"
        
    system_prompt = "You are an API documentation expert. Analyze the provided source code files and extract all HTTP API endpoints (REST routes). Return a JSON object with 'endpoints' (list of objects with 'method', 'path', 'description', 'file') and 'summary' (overall string)."
    
    user_prompt = f"Extract APIs from these files:\n\n{prompt_context}"
    
    result = await chat(system_prompt, user_prompt, model="gemini-2.0-flash", json_mode=True)
    
    if not isinstance(result, dict) or "endpoints" not in result:
        return {"endpoints": [], "summary": "Failed to analyze API endpoints."}
        
    return result

@router.get("/{workspace_id}/architecture")
async def get_architecture_review(workspace_id: int, db: Session = Depends(get_db)):
    """Analyze the overall architecture of the workspace."""
    files = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id).limit(20).all()
    
    if not files:
        return {"score": 0, "findings": [], "summary": "No code found to analyze."}
        
    prompt_context = ""
    for f in files:
        prompt_context += f"--- {f.file_path} ---\n{f.content[:2000]}\n\n"
        
    system_prompt = "You are a Principal Software Architect. Analyze the provided source code and evaluate its macro-architecture. Look for tight coupling, God classes/functions, lack of separation of concerns, and structural bottlenecks. Return a JSON object with 'score' (A, B, C, D, F), 'findings' (list of objects with 'title', 'description', 'impact'), and 'summary' (overall string)."
    
    user_prompt = f"Analyze this architecture:\n\n{prompt_context}"
    
    result = await chat(system_prompt, user_prompt, model="gemini-2.0-flash", json_mode=True)
    
    if not isinstance(result, dict) or "score" not in result:
        return {"score": "N/A", "findings": [], "summary": "Failed to analyze architecture."}
        
    return result


