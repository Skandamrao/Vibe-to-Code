# ──────────────────────────────────────────────────────────
#  history.py  –  History REST APIs for Projects and Debug Sessions
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models.db_models import Project, DebugSession

router = APIRouter()

# ── Schemas ───────────────────────────────────────────────
class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None

class ProjectOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    created_at: datetime
    
    class Config:
        orm_mode = True
        from_attributes = True

class DebugSessionCreate(BaseModel):
    code_snippet: str
    language: str
    explanation: str

class DebugSessionOut(BaseModel):
    id: int
    code_snippet: str
    language: str
    explanation: str
    created_at: datetime
    
    class Config:
        orm_mode = True
        from_attributes = True

# ── Endpoints ─────────────────────────────────────────────

@router.get("/projects", response_model=List[ProjectOut])
def get_projects(db: Session = Depends(get_db)):
    """Retrieve all saved projects."""
    return db.query(Project).order_by(Project.created_at.desc()).all()

@router.post("/projects", response_model=ProjectOut)
def create_project(project: ProjectCreate, db: Session = Depends(get_db)):
    """Save a new project."""
    db_project = Project(**project.model_dump())
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    return db_project

@router.get("/debugs", response_model=List[DebugSessionOut])
def get_debug_sessions(db: Session = Depends(get_db)):
    """Retrieve all saved debug sessions."""
    return db.query(DebugSession).order_by(DebugSession.created_at.desc()).all()

@router.post("/debugs", response_model=DebugSessionOut)
def create_debug_session(session: DebugSessionCreate, db: Session = Depends(get_db)):
    """Save a new debug session."""
    db_session = DebugSession(**session.model_dump())
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    return db_session
