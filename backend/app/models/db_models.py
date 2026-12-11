from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.database import Base

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class DebugSession(Base):
    __tablename__ = "debug_sessions"

    id = Column(Integer, primary_key=True, index=True)
    code_snippet = Column(Text)
    language = Column(String)
    explanation = Column(Text)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class Workspace(Base):
    __tablename__ = "workspaces"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    
    files = relationship("WorkspaceFile", back_populates="workspace", cascade="all, delete")
    snapshots = relationship("Snapshot", back_populates="workspace", cascade="all, delete")

class WorkspaceFile(Base):
    __tablename__ = "workspace_files"
    
    id = Column(Integer, primary_key=True, index=True)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"))
    file_path = Column(String, index=True)
    content = Column(Text)
    language = Column(String)
    
    workspace = relationship("Workspace", back_populates="files")

class Snapshot(Base):
    __tablename__ = "snapshots"
    
    id = Column(Integer, primary_key=True, index=True)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"))
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    description = Column(String)
    patch_data = Column(Text)  # JSON string representing the patches
    
    workspace = relationship("Workspace", back_populates="snapshots")

class FileIndex(Base):
    __tablename__ = "file_indexes"
    
    id = Column(Integer, primary_key=True, index=True)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"))
    file_path = Column(String, index=True)
    entity_type = Column(String, index=True)  # 'function', 'class', 'import'
    entity_name = Column(String, index=True)

class CodeChunk(Base):
    __tablename__ = "code_chunks"
    
    id = Column(Integer, primary_key=True, index=True)
    workspace_id = Column(Integer, ForeignKey("workspaces.id"), index=True)
    file_path = Column(String)
    content = Column(Text)
    embedding = Column(Text)  # JSON serialized array of floats


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(180), nullable=False)
    organization = Column(String(160), default="")
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class ServiceFeedback(Base):
    __tablename__ = "service_feedback"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), default="Anonymous")
    rating = Column(Integer, nullable=False)
    category = Column(String(80), default="General Experience")
    comment = Column(Text, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


