# ──────────────────────────────────────────────────────────
#  workspace.py  –  Workspace & File System Management
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from datetime import datetime
import os
import re

from app.database import get_db
from app.models.db_models import Workspace, WorkspaceFile, FileIndex, CodeChunk

router = APIRouter()

# ── Schemas ───────────────────────────────────────────────
class WorkspaceCreate(BaseModel):
    name: str

class WorkspaceOut(BaseModel):
    id: int
    name: str
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class FileUpload(BaseModel):
    file_path: str
    content: str
    language: str

class FileUploadBatch(BaseModel):
    files: List[FileUpload]

# We reuse the FileNode interface for frontend compatibility
class FileNode(BaseModel):
    id: str
    name: str
    type: str
    language: Optional[str] = None
    path: str
    code: Optional[str] = None
    children: Optional[List["FileNode"]] = None

# ── Endpoints ─────────────────────────────────────────────

@router.post("/", response_model=WorkspaceOut)
def create_workspace(ws: WorkspaceCreate, db: Session = Depends(get_db)):
    """Initialize a new workspace."""
    db_ws = Workspace(name=ws.name)
    db.add(db_ws)
    db.commit()
    db.refresh(db_ws)
    return db_ws

@router.get("/", response_model=List[WorkspaceOut])
def list_workspaces(db: Session = Depends(get_db)):
    """List all workspaces."""
    return db.query(Workspace).order_by(Workspace.created_at.desc()).all()

@router.post("/{workspace_id}/files")
def upload_files(workspace_id: int, batch: FileUploadBatch, db: Session = Depends(get_db)):
    """Upload a batch of files to a workspace."""
    ws = db.query(Workspace).filter(Workspace.id == workspace_id).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")
        
    for f in batch.files:
        # Feature 29: Safe File System Boundaries (Prevent Path Traversal)
        clean_path = f.file_path.replace("\\", "/")
        if (
            ".." in clean_path.split("/")
            or clean_path.startswith("/")
            or os.path.isabs(clean_path)
            or re.match(r"^[A-Za-z]:", clean_path)
        ):
            raise HTTPException(status_code=400, detail=f"Invalid file path detected: {clean_path}")

        existing = db.query(WorkspaceFile).filter(
            WorkspaceFile.workspace_id == workspace_id,
            WorkspaceFile.file_path == clean_path,
        ).first()
        if existing:
            existing.content = f.content
            existing.language = f.language
        else:
            db_file = WorkspaceFile(
                workspace_id=workspace_id,
                file_path=clean_path,
                content=f.content,
                language=f.language
            )
            db.add(db_file)
    
    db.commit()
    return {"message": f"Saved {len(batch.files)} files."}

@router.get("/{workspace_id}/tree", response_model=FileNode)
def get_workspace_tree(workspace_id: int, db: Session = Depends(get_db)):
    """Reconstruct a FileNode tree from flattened WorkspaceFiles."""
    ws = db.query(Workspace).filter(Workspace.id == workspace_id).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")
        
    files = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id).all()
    
    # Build tree
    root = FileNode(id="root", name=ws.name, type="folder", path="", children=[])
    
    for f in files:
        parts = f.file_path.split("/")
        current = root
        
        for i, part in enumerate(parts):
            is_last = (i == len(parts) - 1)
            # Find or create child
            child = next((c for c in current.children if c.name == part), None)
            
            if not child:
                child_path = "/".join(parts[:i+1])
                if is_last:
                    child = FileNode(
                        id=str(f.id), 
                        name=part, 
                        type="file", 
                        language=f.language,
                        path=child_path,
                        code=f.content
                    )
                else:
                    child = FileNode(
                        id=child_path, 
                        name=part, 
                        type="folder", 
                        path=child_path,
                        children=[]
                    )
                current.children.append(child)
            
            current = child
            
    return root


@router.delete("/{workspace_id}")
def delete_workspace(workspace_id: int, db: Session = Depends(get_db)):
    """Delete a workspace and all associated files, indexes, chunks, and snapshots."""
    ws = db.query(Workspace).filter(Workspace.id == workspace_id).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Workspace not found")

    db.query(FileIndex).filter(FileIndex.workspace_id == workspace_id).delete()
    db.query(CodeChunk).filter(CodeChunk.workspace_id == workspace_id).delete()
    db.delete(ws)
    db.commit()
    return {"message": f"Workspace {workspace_id} deleted."}
