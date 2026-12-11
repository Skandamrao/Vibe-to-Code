# ──────────────────────────────────────────────────────────
#  system.py  –  Runtime AI Status, Safe Key Management,
#                Contact Requests & Service Feedback
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.config import mask_api_key, set_gemini_api_key, settings
from app.database import get_db
from app.models.db_models import ContactMessage, ServiceFeedback
from app.services.live_analyzer import clear_live_cache
from app.utils.ai_client import get_ai_status, reset_ai_client, verify_gemini_key

router = APIRouter()

_LOCAL_HOSTS = {"127.0.0.1", "::1", "localhost", "testclient"}


class AiKeyUpdateRequest(BaseModel):
    api_key: str = Field(default="", max_length=512)
    persist: bool = True
    verify: bool = True


@router.get("/ai-status")
async def read_ai_status():
    """Return non-sensitive Gemini AI configuration and connectivity status."""
    return get_ai_status()


@router.post("/ai-key")
async def update_ai_key(req: AiKeyUpdateRequest, request: Request):
    """
    Hot-swap GEMINI_API_KEY in memory (and optionally persist to backend/.env).
    Restricted to local/loopback requests by default unless ALLOW_REMOTE_KEY_UPDATE=true.
    """
    client_host = request.client.host if request.client else ""
    if not settings.allow_remote_key_update and client_host not in _LOCAL_HOSTS:
        raise HTTPException(
            status_code=403,
            detail="Runtime API key updates are restricted to localhost unless ALLOW_REMOTE_KEY_UPDATE=true.",
        )

    cleaned = req.api_key.strip()
    preview = set_gemini_api_key(cleaned, persist=req.persist)
    reset_ai_client()
    clear_live_cache()

    if not cleaned:
        return {
            "configured": False,
            "status": "fallback",
            "key_preview": "",
            "verified": False,
            "message": "GEMINI_API_KEY cleared — deterministic AST & static analyzers are active.",
        }

    verified = False
    message = "GEMINI_API_KEY saved and active."
    status = "configured"

    if req.verify:
        verified, message = await verify_gemini_key(cleaned)
        status = "connected" if verified else "error"

    return {
        "configured": True,
        "status": status,
        "key_preview": preview or mask_api_key(cleaned),
        "verified": verified,
        "message": message,
    }


class ContactRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=180)
    organization: str = Field(default="", max_length=160)
    message: str = Field(..., min_length=5, max_length=2000)


class FeedbackRequest(BaseModel):
    name: str = Field(default="Anonymous", max_length=120)
    rating: int = Field(..., ge=1, le=5)
    category: str = Field(default="General Experience", max_length=80)
    comment: str = Field(..., min_length=4, max_length=2000)


@router.post("/contact")
async def submit_contact(req: ContactRequest, db: Session = Depends(get_db)):
    """Save a contact/connect inquiry for Team Cognivis."""
    if "@" not in req.email or "." not in req.email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    entry = ContactMessage(
        name=req.name.strip(),
        email=req.email.strip(),
        organization=req.organization.strip(),
        message=req.message.strip(),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return {
        "id": entry.id,
        "status": "received",
        "message": f"Thanks {entry.name}! Team Cognivis has received your inquiry (#CT-{entry.id}).",
    }


@router.post("/feedback")
async def submit_feedback(req: FeedbackRequest, db: Session = Depends(get_db)):
    """Save user rating and feedback for Vibe-To-Code Logic Visualizer."""
    entry = ServiceFeedback(
        name=req.name.strip() or "Anonymous",
        rating=req.rating,
        category=req.category.strip() or "General Experience",
        comment=req.comment.strip(),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return {
        "id": entry.id,
        "status": "saved",
        "rating": entry.rating,
        "message": f"Thank you for rating us {entry.rating}/5! Your feedback (#FB-{entry.id}) has been recorded.",
    }


@router.get("/feedback")
async def list_recent_feedback(db: Session = Depends(get_db)):
    """Return latest feedback count and average rating plus top recent entries."""
    entries = (
        db.query(ServiceFeedback)
        .order_by(ServiceFeedback.created_at.desc(), ServiceFeedback.id.desc())
        .limit(6)
        .all()
    )
    total = db.query(ServiceFeedback).count()
    all_ratings = [row.rating for row in db.query(ServiceFeedback.rating).all()]
    avg_rating = round(sum(all_ratings) / len(all_ratings), 1) if all_ratings else 0.0
    return {
        "total": total,
        "average_rating": avg_rating,
        "recent": [
            {
                "id": item.id,
                "name": item.name,
                "rating": item.rating,
                "category": item.category,
                "comment": item.comment,
                "created_at": item.created_at.isoformat() if item.created_at else None,
            }
            for item in entries
        ],
    }
