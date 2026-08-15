# ──────────────────────────────────────────────────────────
#  rag_engine.py  –  Codebase Retrieval-Augmented Gen
# ──────────────────────────────────────────────────────────

import json
import numpy as np
import google.generativeai as genai
from sqlalchemy.orm import Session
from app.models.db_models import CodeChunk, WorkspaceFile

# Chunking params
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200

def chunk_text(text: str, size: int, overlap: int):
    """Simple character-based chunking."""
    if not text:
        return []
    chunks = []
    i = 0
    while i < len(text):
        chunks.append(text[i:i+size])
        i += size - overlap
    return chunks

def embed_texts(texts: list[str]):
    """Call Gemini to get embeddings."""
    if not texts:
        return []
    
    try:
        # text-embedding-004 is the recommended model for embeddings
        result = genai.embed_content(
            model="models/text-embedding-004",
            content=texts,
            task_type="retrieval_document"
        )
        return result['embedding']
    except Exception as e:
        print(f"Embedding error: {e}")
        # Return zeros fallback just so it doesn't crash entirely if quota fails
        return [[0.0] * 768 for _ in texts]

def build_rag_index(workspace_id: int, db: Session):
    """Chunk all workspace files and embed them."""
    # Delete old chunks
    db.query(CodeChunk).filter(CodeChunk.workspace_id == workspace_id).delete()
    
    files = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id).all()
    
    all_chunks = []
    for f in files:
        if not f.content: continue
        # Ignore very large files for embeddings to save time/tokens
        if len(f.content) > 100000: 
            continue
            
        file_chunks = chunk_text(f.content, CHUNK_SIZE, CHUNK_OVERLAP)
        for i, c in enumerate(file_chunks):
            # Prepend context to chunk
            contextualized_chunk = f"File: {f.file_path}\nPart {i+1}\n\n{c}"
            all_chunks.append({
                "workspace_id": workspace_id,
                "file_path": f.file_path,
                "content": contextualized_chunk
            })
            
    # Process in batches to avoid payload limits
    BATCH_SIZE = 50
    for i in range(0, len(all_chunks), BATCH_SIZE):
        batch = all_chunks[i:i+BATCH_SIZE]
        texts = [b["content"] for b in batch]
        embeddings = embed_texts(texts)
        
        for j, b in enumerate(batch):
            db_chunk = CodeChunk(
                workspace_id=b["workspace_id"],
                file_path=b["file_path"],
                content=b["content"],
                embedding=json.dumps(embeddings[j])
            )
            db.add(db_chunk)
            
    db.commit()

def retrieve_context(workspace_id: int, query: str, db: Session, top_k: int = 5):
    """Retrieve top_k relevant chunks using cosine similarity."""
    try:
        query_emb = genai.embed_content(
            model="models/text-embedding-004",
            content=query,
            task_type="retrieval_query"
        )['embedding']
    except Exception as e:
        print(f"Query embedding error: {e}")
        return []

    chunks = db.query(CodeChunk).filter(CodeChunk.workspace_id == workspace_id).all()
    if not chunks:
        return []
        
    query_vec = np.array(query_emb)
    
    scored_chunks = []
    for c in chunks:
        vec = np.array(json.loads(c.embedding))
        # Cosine similarity
        norm_query = np.linalg.norm(query_vec)
        norm_vec = np.linalg.norm(vec)
        if norm_query == 0 or norm_vec == 0:
            sim = 0
        else:
            sim = np.dot(query_vec, vec) / (norm_query * norm_vec)
            
        scored_chunks.append((sim, c))
        
    scored_chunks.sort(key=lambda x: x[0], reverse=True)
    return [c[1] for c in scored_chunks[:top_k]]
