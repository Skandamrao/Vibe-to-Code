# ──────────────────────────────────────────────────────────
#  rag_engine.py  –  Codebase Retrieval-Augmented Gen
# ──────────────────────────────────────────────────────────

import json
import logging
import re
import numpy as np
from google import genai
from sqlalchemy.orm import Session

from app.config import settings
from app.models.db_models import CodeChunk, WorkspaceFile

logger = logging.getLogger(__name__)

# Chunking params
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200
EMBEDDING_DIM = 768

_client = None


def _get_client():
    global _client
    if _client is None and settings.gemini_api_key:
        _client = genai.Client(api_key=settings.gemini_api_key)
    return _client


def chunk_text(text: str, size: int, overlap: int):
    """Simple character-based chunking."""
    if not text:
        return []
    chunks = []
    i = 0
    while i < len(text):
        chunks.append(text[i:i + size])
        i += size - overlap
    return chunks


def embed_texts(texts: list[str], task_type: str = "RETRIEVAL_DOCUMENT"):
    """Call Gemini to get embeddings, falling back to zero vectors if unavailable."""
    if not texts:
        return []

    client = _get_client()
    if client is None:
        return [[0.0] * EMBEDDING_DIM for _ in texts]

    try:
        result = client.models.embed_content(
            model="gemini-embedding-001",
            contents=texts,
            config={"task_type": task_type, "output_dimensionality": EMBEDDING_DIM},
        )
        return [list(emb.values) for emb in result.embeddings]
    except Exception as e:
        logger.warning(f"Embedding error (using keyword fallback): {e}")
        return [[0.0] * EMBEDDING_DIM for _ in texts]


def build_rag_index(workspace_id: int, db: Session):
    """Chunk all workspace files and embed them."""
    db.query(CodeChunk).filter(CodeChunk.workspace_id == workspace_id).delete()

    files = db.query(WorkspaceFile).filter(WorkspaceFile.workspace_id == workspace_id).all()

    all_chunks = []
    for f in files:
        if not f.content:
            continue
        if len(f.content) > 100000:
            continue

        file_chunks = chunk_text(f.content, CHUNK_SIZE, CHUNK_OVERLAP)
        for i, c in enumerate(file_chunks):
            contextualized_chunk = f"File: {f.file_path}\nPart {i + 1}\n\n{c}"
            all_chunks.append({
                "workspace_id": workspace_id,
                "file_path": f.file_path,
                "content": contextualized_chunk,
            })

    batch_size = 50
    for i in range(0, len(all_chunks), batch_size):
        batch = all_chunks[i:i + batch_size]
        texts = [b["content"] for b in batch]
        embeddings = embed_texts(texts, task_type="RETRIEVAL_DOCUMENT")

        for j, b in enumerate(batch):
            db_chunk = CodeChunk(
                workspace_id=b["workspace_id"],
                file_path=b["file_path"],
                content=b["content"],
                embedding=json.dumps(embeddings[j]),
            )
            db.add(db_chunk)

    db.commit()


def _keyword_retrieve(chunks: list[CodeChunk], query: str, top_k: int) -> list[CodeChunk]:
    """Deterministic keyword-overlap fallback when embeddings are unavailable."""
    tokens = [t for t in re.findall(r"[A-Za-z0-9_]+", query.lower()) if len(t) > 1]
    if not tokens:
        return chunks[:top_k]

    scored = []
    for c in chunks:
        haystack = f"{c.file_path}\n{c.content}".lower()
        score = sum(haystack.count(tok) for tok in tokens)
        if any(tok in c.file_path.lower() for tok in tokens):
            score += 3
        scored.append((score, c))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [c for score, c in scored[:top_k] if score > 0] or chunks[:top_k]


def retrieve_context(workspace_id: int, query: str, db: Session, top_k: int = 5):
    """Retrieve top_k relevant chunks using cosine similarity with keyword fallback."""
    chunks = db.query(CodeChunk).filter(CodeChunk.workspace_id == workspace_id).all()
    if not chunks:
        return []

    query_vecs = embed_texts([query], task_type="RETRIEVAL_QUERY")
    query_vec = np.array(query_vecs[0]) if query_vecs else np.zeros(EMBEDDING_DIM)
    norm_query = np.linalg.norm(query_vec)

    if norm_query == 0:
        return _keyword_retrieve(chunks, query, top_k)

    scored_chunks = []
    has_nonzero_chunk = False
    for c in chunks:
        vec = np.array(json.loads(c.embedding))
        norm_vec = np.linalg.norm(vec)
        if norm_vec == 0 or len(vec) != len(query_vec):
            sim = 0.0
        else:
            has_nonzero_chunk = True
            sim = float(np.dot(query_vec, vec) / (norm_query * norm_vec))
        scored_chunks.append((sim, c))

    if not has_nonzero_chunk:
        return _keyword_retrieve(chunks, query, top_k)

    scored_chunks.sort(key=lambda x: x[0], reverse=True)
    return [c[1] for c in scored_chunks[:top_k]]
