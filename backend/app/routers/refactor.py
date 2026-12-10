# ──────────────────────────────────────────────────────────
#  refactor.py  –  Multi-file AI refactoring and snapshots
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List
from sqlalchemy.orm import Session
import json

from app.database import get_db
from app.models.db_models import Workspace, WorkspaceFile, Snapshot
from app.utils.ai_client import chat
from app.services.rag_engine import retrieve_context

router = APIRouter()

class RefactorRequest(BaseModel):
    workspace_id: int
    prompt: str
    active_file: str

class FilePatch(BaseModel):
    file_path: str
    new_content: str

class RefactorResponse(BaseModel):
    explanation: str
    patches: List[FilePatch]

class ApplyPatchRequest(BaseModel):
    workspace_id: int
    patches: List[FilePatch]
    description: str

@router.post("/suggest", response_model=RefactorResponse)
async def suggest_refactor(req: RefactorRequest, db: Session = Depends(get_db)):
    """Generate multi-file refactoring suggestions."""
    
    # Get active file content
    active = db.query(WorkspaceFile).filter(
        WorkspaceFile.workspace_id == req.workspace_id,
        WorkspaceFile.file_path == req.active_file
    ).first()
    
    if not active:
        raise HTTPException(status_code=404, detail="Active file not found in workspace")

    # Get RAG context in case refactor needs to touch other files
    context_chunks = retrieve_context(req.workspace_id, req.prompt, db, top_k=5)
    
    context_str = ""
    for i, chunk in enumerate(context_chunks):
        if chunk.file_path != req.active_file:
            context_str += f"\n--- Related File: {chunk.file_path} ---\n{chunk.content}\n"

    system_prompt = f"""
    You are an expert Principal Software Architect.
    The user wants to refactor or modify code starting from {req.active_file}.
    
    Active File ({req.active_file}):
    ```
    {active.content}
    ```
    
    Other codebase context that might be relevant:
    {context_str}
    
    Analyze the request and provide the complete new code for any files that need to be modified.
    Return a JSON object with this exact structure:
    {{
        "explanation": "Brief explanation of what you changed and why.",
        "patches": [
            {{
                "file_path": "path/to/file",
                "new_content": "the complete entire new source code for the file"
            }}
        ]
    }}
    IMPORTANT: Provide the ENTIRE file content in 'new_content', do not use snippets or elisions.
    """
    
    try:
        result = await chat(
            system_prompt=system_prompt,
            user_prompt=req.prompt,
            model="gemini-2.0-flash",
            temperature=0.2,
            json_mode=True
        )
        if isinstance(result, dict):
            if "_mock" in result:
                return RefactorResponse(
                    explanation=result.get("explanation", "AI service unavailable. Configure a valid GEMINI_API_KEY."),
                    patches=[]
                )
            if "patches" in result:
                return RefactorResponse(
                    explanation=result.get("explanation", "Refactoring plan generated."),
                    patches=result.get("patches", [])
                )
        raise ValueError("Unexpected AI response format.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/apply")
def apply_patches(req: ApplyPatchRequest, db: Session = Depends(get_db)):
    """Apply patches and create a rollback snapshot."""
    ws = db.query(Workspace).filter(Workspace.id == req.workspace_id).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")

    # 1. Create snapshot of old data
    old_data = []
    for patch in req.patches:
        f = db.query(WorkspaceFile).filter(
            WorkspaceFile.workspace_id == req.workspace_id,
            WorkspaceFile.file_path == patch.file_path
        ).first()
        
        if f:
            old_data.append({
                "file_path": f.file_path,
                "content": f.content
            })
            # 2. Update file
            f.content = patch.new_content
        else:
            # New file creation via refactor
            old_data.append({
                "file_path": patch.file_path,
                "content": None # Indicates it didn't exist
            })
            new_f = WorkspaceFile(
                workspace_id=req.workspace_id,
                file_path=patch.file_path,
                content=patch.new_content,
                language="unknown" # simplistic for now
            )
            db.add(new_f)
            
    snapshot = Snapshot(
        workspace_id=req.workspace_id,
        description=req.description,
        patch_data=json.dumps(old_data)
    )
    db.add(snapshot)
    db.commit()
    
    return {"message": "Patches applied successfully", "snapshot_id": snapshot.id}

@router.post("/rollback/{snapshot_id}")
def rollback_snapshot(snapshot_id: int, db: Session = Depends(get_db)):
    """Roll back files to a previous snapshot."""
    snapshot = db.query(Snapshot).filter(Snapshot.id == snapshot_id).first()
    if not snapshot:
        raise HTTPException(status_code=404, detail="Snapshot not found")
        
    old_data = json.loads(snapshot.patch_data)
    
    for item in old_data:
        f = db.query(WorkspaceFile).filter(
            WorkspaceFile.workspace_id == snapshot.workspace_id,
            WorkspaceFile.file_path == item["file_path"]
        ).first()
        
        if item["content"] is None:
            # File was created in that patch, so we delete it
            if f: db.delete(f)
        else:
            if f:
                f.content = item["content"]
            else:
                db.add(WorkspaceFile(
                    workspace_id=snapshot.workspace_id,
                    file_path=item["file_path"],
                    content=item["content"]
                ))
                
    # We can delete the snapshot now that we've rolled back
    db.delete(snapshot)
    db.commit()
    
    return {"message": "Rollback successful"}

@router.get("/snapshots/{workspace_id}")
def get_snapshots(workspace_id: int, db: Session = Depends(get_db)):
    """Get all snapshots for a workspace."""
    ws = db.query(Workspace).filter(Workspace.id == workspace_id).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")

    snapshots = db.query(Snapshot).filter(
        Snapshot.workspace_id == workspace_id
    ).order_by(Snapshot.created_at.desc()).all()
    
    return [
        {
            "id": s.id,
            "description": s.description,
            "created_at": s.created_at,
            "num_files": len(json.loads(s.patch_data)) if s.patch_data else 0
        }
        for s in snapshots
    ]
