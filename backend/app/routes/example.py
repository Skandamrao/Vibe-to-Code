# ──────────────────────────────────────────────────────────
#  Example Routes  –  /api/example
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, HTTPException

from app.models.example import ExampleItem, example_db

router = APIRouter()


@router.get("/", response_model=list[ExampleItem])
async def get_all():
    """Return all example items."""
    return example_db


@router.get("/{item_id}", response_model=ExampleItem)
async def get_by_id(item_id: int):
    """Return a single item by ID."""
    item = next((i for i in example_db if i.id == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item
