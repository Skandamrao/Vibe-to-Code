# ──────────────────────────────────────────────────────────
#  Example Model  –  Pydantic schema + placeholder data
#  Replace with a real database model (SQLAlchemy, Tortoise,
#  Beanie, etc.) when ready.
# ──────────────────────────────────────────────────────────

from pydantic import BaseModel


class ExampleItem(BaseModel):
    """Schema for an example resource."""

    id: int
    name: str
    description: str


# In-memory placeholder data ──────────────────────────────
example_db: list[ExampleItem] = [
    ExampleItem(id=1, name="Alpha", description="First example item"),
    ExampleItem(id=2, name="Beta", description="Second example item"),
    ExampleItem(id=3, name="Gamma", description="Third example item"),
]
