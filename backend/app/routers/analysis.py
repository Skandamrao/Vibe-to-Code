# ──────────────────────────────────────────────────────────
#  analysis.py  –  Codebase Analysis and Search
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from typing import List, Optional
import json
import re

from app.database import get_db
from app.models.db_models import WorkspaceFile, FileIndex, Workspace
from app.services.ast_parser import parse_code
from app.services.rag_engine import build_rag_index
from app.utils.ai_client import chat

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


def _ensure_workspace(workspace_id: int, db: Session) -> Workspace:
    ws = db.query(Workspace).filter(Workspace.id == workspace_id).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return ws


@router.post("/{workspace_id}/index")
def index_workspace(workspace_id: int, db: Session = Depends(get_db)):
    """Parse all files in a workspace and populate the FileIndex."""
    _ensure_workspace(workspace_id, db)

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

    try:
        build_rag_index(workspace_id, db)
    except Exception as e:
        print(f"Failed to build RAG index: {e}")

    return {"message": f"Successfully indexed {count} AST entities and generated RAG embeddings."}


@router.post("/{workspace_id}/search", response_model=List[SearchResult])
def search_codebase(workspace_id: int, q: SearchQuery, db: Session = Depends(get_db)):
    """Search for functions, classes, imports, and matching files across the workspace."""
    _ensure_workspace(workspace_id, db)

    term = q.query.strip()
    if not term:
        return []

    results = db.query(FileIndex).filter(
        FileIndex.workspace_id == workspace_id,
        FileIndex.entity_name.ilike(f"%{term}%")
    ).limit(40).all()

    out = [
        SearchResult(file_path=r.file_path, entity_type=r.entity_type, entity_name=r.entity_name)
        for r in results
    ]

    if len(out) < 50:
        matching_files = db.query(WorkspaceFile).filter(
            WorkspaceFile.workspace_id == workspace_id,
            WorkspaceFile.file_path.ilike(f"%{term}%")
        ).limit(50 - len(out)).all()
        seen_paths = {(item.file_path, item.entity_type, item.entity_name) for item in out}
        for mf in matching_files:
            entry = (mf.file_path, "file", mf.file_path.split("/")[-1])
            if entry not in seen_paths:
                seen_paths.add(entry)
                out.append(SearchResult(file_path=entry[0], entity_type=entry[1], entity_name=entry[2]))

    return out


@router.get("/{workspace_id}/dependencies", response_model=DependencyGraph)
def get_dependencies(workspace_id: int, db: Session = Depends(get_db)):
    """Generate a high-level file dependency graph based on AST imports."""
    _ensure_workspace(workspace_id, db)

    files = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id).all()
    file_paths = {f.file_path for f in files}

    edges = []

    for f in files:
        imports = db.query(FileIndex).filter(
            FileIndex.workspace_id == workspace_id,
            FileIndex.file_path == f.file_path,
            FileIndex.entity_type == "import"
        ).all()

        for imp in imports:
            imp_text = imp.entity_name.lower()
            for target_path in file_paths:
                if target_path == f.file_path:
                    continue
                import_name = target_path.split("/")[-1].rsplit(".", 1)[0].lower()
                if len(import_name) > 1 and re.search(rf"\b{re.escape(import_name)}\b", imp_text):
                    edges.append(DependencyEdge(source=f.file_path, target=target_path))
                    break

    unique_edges = []
    seen = set()
    for e in edges:
        tup = (e.source, e.target)
        if tup not in seen:
            seen.add(tup)
            unique_edges.append(e)

    return DependencyGraph(
        nodes=sorted(list(file_paths)),
        edges=unique_edges
    )


@router.get("/{workspace_id}/health")
def get_workspace_health(workspace_id: int, db: Session = Depends(get_db)):
    """Calculate overall code health metrics."""
    _ensure_workspace(workspace_id, db)

    files = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id).all()

    total_loc = 0
    total_complexity = 0
    file_count = 0

    for f in files:
        if not f.content:
            continue
        res = parse_code(f.content, f.language or "python")
        total_loc += res.loc
        total_complexity += res.complexity
        file_count += 1

    avg_complexity = round(total_complexity / file_count, 2) if file_count > 0 else 0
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
                cycle_start_idx = path.index(neighbor)
                cycle = path[cycle_start_idx:]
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

    return {"impacted_files": sorted(list(impacted))}


class SecurityScanRequest(BaseModel):
    file_paths: Optional[List[str]] = None


_STATIC_SECURITY_RULES = [
    (
        re.compile(r"(?i)(api[_-]?key|secret|password|token)\s*=\s*['\"][A-Za-z0-9_\-]{12,}['\"]"),
        "High",
        "Potential hardcoded secret or credential detected in source code.",
        "Move sensitive credentials into environment variables (e.g. `.env`) and load them via configuration.",
    ),
    (
        re.compile(r"\b(eval|exec)\s*\("),
        "High",
        "Dynamic code execution (`eval` / `exec`) can lead to arbitrary code execution.",
        "Replace dynamic evaluation with explicit parsing or safe dispatch tables.",
    ),
    (
        re.compile(r"subprocess\.\w+\([^)]*shell\s*=\s*True"),
        "High",
        "`subprocess` called with `shell=True`, risking shell command injection.",
        "Pass an argument list with `shell=False` instead of a shell command string.",
    ),
    (
        re.compile(r"(dangerouslySetInnerHTML|\.innerHTML\s*=)"),
        "Medium",
        "Direct HTML injection sink (`innerHTML` / `dangerouslySetInnerHTML`) found.",
        "Sanitize HTML content or render structured JSX/text nodes instead.",
    ),
    (
        re.compile(r"verify\s*=\s*False"),
        "Medium",
        "TLS certificate verification disabled (`verify=False`).",
        "Enable certificate verification in production requests.",
    ),
]


def _static_security_scan(files: List[WorkspaceFile]) -> dict:
    vulns = []
    for f in files:
        content = f.content or ""
        for pattern, severity, desc, remediation in _STATIC_SECURITY_RULES:
            if pattern.search(content):
                vulns.append({
                    "file": f.file_path,
                    "severity": severity,
                    "description": desc,
                    "remediation": remediation,
                })
    return {
        "vulnerabilities": vulns,
        "summary": (
            f"Static security scan inspected {len(files)} file(s) (AI unavailable) and found {len(vulns)} potential issue(s)."
        ),
    }


@router.post("/{workspace_id}/security")
async def run_security_scan(
    workspace_id: int,
    req: Optional[SecurityScanRequest] = Body(default=None),
    db: Session = Depends(get_db),
):
    """Run an AI security scan on the workspace or specific files, with static rule fallback."""
    _ensure_workspace(workspace_id, db)

    query = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id)
    if req and req.file_paths:
        query = query.filter(WorkspaceFile.file_path.in_(req.file_paths))

    files = query.limit(10).all()

    if not files:
        return {"vulnerabilities": [], "summary": "No code found to scan."}

    prompt_context = ""
    for f in files:
        prompt_context += f"--- {f.file_path} ---\n{(f.content or '')[:2000]}\n\n"

    system_prompt = (
        "You are a senior security engineer. Analyze the provided code for security vulnerabilities "
        "(e.g. XSS, SQLi, secrets in code, logic flaws). Return a JSON object with 'vulnerabilities' "
        "(list of objects with 'file', 'severity', 'description', 'remediation') and 'summary' (overall string)."
    )

    user_prompt = f"Scan these files:\n\n{prompt_context}"

    result = await chat(system_prompt, user_prompt, model="gemini-2.0-flash", json_mode=True)

    if not isinstance(result, dict) or "vulnerabilities" not in result:
        return _static_security_scan(files)

    return result


def _static_package_intel(files: List[WorkspaceFile]) -> dict:
    insights = []
    for f in files:
        name = f.file_path.lower()
        content = f.content or ""
        if name.endswith("package.json"):
            try:
                data = json.loads(content)
                for section in ("dependencies", "devDependencies"):
                    deps = data.get(section) or {}
                    for pkg, ver in list(deps.items())[:25]:
                        ver_str = str(ver)
                        if ver_str in ("*", "latest") or ver_str.startswith("^0."):
                            insights.append({
                                "package": pkg,
                                "type": "outdated" if ver_str.startswith("^0.") else "best-practice",
                                "description": f"Found `{pkg}: {ver_str}` in `{f.file_path}` ({section}). Consider pinning a stable semver range.",
                            })
                        else:
                            insights.append({
                                "package": pkg,
                                "type": "info",
                                "description": f"Declared in `{f.file_path}` ({section}) at `{ver_str}`.",
                            })
            except json.JSONDecodeError:
                insights.append({
                    "package": f.file_path,
                    "type": "best-practice",
                    "description": "Could not parse package.json as valid JSON.",
                })
        elif name.endswith("requirements.txt"):
            for raw_line in content.splitlines():
                line = raw_line.strip()
                if not line or line.startswith("#"):
                    continue
                pkg = re.split(r"[<>=!~;\s\[]", line, maxsplit=1)[0]
                if "==" not in line:
                    insights.append({
                        "package": pkg,
                        "type": "best-practice",
                        "description": f"`{line}` in `{f.file_path}` is not exact-pinned with `==`.",
                    })
                else:
                    insights.append({
                        "package": pkg,
                        "type": "info",
                        "description": f"Pinned requirement `{line}` in `{f.file_path}`.",
                    })

    return {
        "insights": insights[:40],
        "summary": (
            f"Static dependency audit inspected {len(files)} manifest file(s) (AI unavailable) and cataloged {len(insights)} package entries."
        ),
    }


@router.get("/{workspace_id}/package-intel")
async def get_package_intel(workspace_id: int, db: Session = Depends(get_db)):
    """Provide AI intelligence on dependencies (package.json, requirements.txt) with static fallback."""
    _ensure_workspace(workspace_id, db)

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
        prompt_context += f"--- {f.file_path} ---\n{(f.content or '')[:5000]}\n\n"

    system_prompt = (
        "You are a DevOps and Dependency Intelligence expert. Analyze the provided dependency files. "
        "Identify outdated packages, known CVEs, or general best practice warnings. Return a JSON object with "
        "'insights' (list of objects with 'package', 'type' (e.g., 'security', 'outdated'), 'description') and 'summary' (string)."
    )

    user_prompt = f"Analyze these dependency files:\n\n{prompt_context}"

    result = await chat(system_prompt, user_prompt, model="gemini-2.0-flash", json_mode=True)

    if not isinstance(result, dict) or "insights" not in result:
        return _static_package_intel(files)

    return result


_ROUTE_PATTERNS = [
    # FastAPI / Flask decorators: @router.get("/path"), @app.post("/path")
    re.compile(r"@(?:router|app)\.(get|post|put|patch|delete|options|head)\(\s*['\"]([^'\"]+)['\"]", re.IGNORECASE),
    # Express style: router.get('/path', ...) or app.post('/path', ...)
    re.compile(r"\b(?:router|app)\.(get|post|put|patch|delete)\(\s*['\"]([^'\"]+)['\"]", re.IGNORECASE),
]


def _static_api_explorer(files: List[WorkspaceFile]) -> dict:
    endpoints = []
    for f in files:
        content = f.content or ""
        for pat in _ROUTE_PATTERNS:
            for match in pat.finditer(content):
                method = match.group(1).upper()
                path = match.group(2)
                endpoints.append({
                    "method": method,
                    "path": path,
                    "description": f"Route handler extracted statically from `{f.file_path}`.",
                    "file": f.file_path,
                })
    return {
        "endpoints": endpoints,
        "summary": (
            f"Static route parser scanned {len(files)} routing file(s) (AI unavailable) and extracted {len(endpoints)} HTTP endpoint(s)."
        ),
    }


@router.get("/{workspace_id}/api-explorer")
async def get_api_explorer(workspace_id: int, db: Session = Depends(get_db)):
    """Extract and document all REST APIs in the workspace with static fallback."""
    _ensure_workspace(workspace_id, db)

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
        prompt_context += f"--- {f.file_path} ---\n{(f.content or '')[:3000]}\n\n"

    system_prompt = (
        "You are an API documentation expert. Analyze the provided source code files and extract all HTTP API "
        "endpoints (REST routes). Return a JSON object with 'endpoints' (list of objects with 'method', 'path', "
        "'description', 'file') and 'summary' (overall string)."
    )

    user_prompt = f"Extract APIs from these files:\n\n{prompt_context}"

    result = await chat(system_prompt, user_prompt, model="gemini-2.0-flash", json_mode=True)

    if not isinstance(result, dict) or "endpoints" not in result:
        return _static_api_explorer(files)

    return result


def _static_architecture_review(workspace_id: int, files: List[WorkspaceFile], db: Session) -> dict:
    health = get_workspace_health(workspace_id, db)
    cycles = get_circular_dependencies(workspace_id, db)["cycles"]
    deps = get_dependencies(workspace_id, db)

    findings = []
    if cycles:
        findings.append({
            "title": f"{len(cycles)} circular dependency cycle(s) detected",
            "description": "Circular imports increase coupling and can cause initialization issues.",
            "impact": "High",
        })

    large_files = [f.file_path for f in files if len((f.content or "").splitlines()) > 400]
    if large_files:
        findings.append({
            "title": f"{len(large_files)} oversized file(s) (>400 lines)",
            "description": f"Consider modularizing: {', '.join(large_files[:5])}.",
            "impact": "Medium",
        })

    if health["avg_complexity"] > 12:
        findings.append({
            "title": f"High average complexity ({health['avg_complexity']})",
            "description": "Several modules contain deep branching logic; extracting helper functions can improve testability.",
            "impact": "Medium",
        })

    score = "A"
    if len(cycles) >= 2 or health["tech_debt_score"] > 60:
        score = "C"
    elif cycles or large_files or health["tech_debt_score"] > 30:
        score = "B"

    return {
        "score": score,
        "findings": findings,
        "summary": (
            f"Static architecture review (AI unavailable): {health['file_count']} files, "
            f"{len(deps.edges)} dependency edges, {len(cycles)} circular import(s), "
            f"tech debt score {health['tech_debt_score']}/100."
        ),
    }


@router.get("/{workspace_id}/architecture")
async def get_architecture_review(workspace_id: int, db: Session = Depends(get_db)):
    """Analyze the overall architecture of the workspace with static fallback."""
    _ensure_workspace(workspace_id, db)

    files = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id).limit(20).all()

    if not files:
        return {"score": "N/A", "findings": [], "summary": "No code found to analyze."}

    prompt_context = ""
    for f in files:
        prompt_context += f"--- {f.file_path} ---\n{(f.content or '')[:2000]}\n\n"

    system_prompt = (
        "You are a Principal Software Architect. Analyze the provided source code and evaluate its macro-architecture. "
        "Look for tight coupling, God classes/functions, lack of separation of concerns, and structural bottlenecks. "
        "Return a JSON object with 'score' (A, B, C, D, F), 'findings' (list of objects with 'title', 'description', 'impact'), "
        "and 'summary' (overall string)."
    )

    user_prompt = f"Analyze this architecture:\n\n{prompt_context}"

    result = await chat(system_prompt, user_prompt, model="gemini-2.0-flash", json_mode=True)

    if not isinstance(result, dict) or "score" not in result:
        return _static_architecture_review(workspace_id, files, db)

    return result
