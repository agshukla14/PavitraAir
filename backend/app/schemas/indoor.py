from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class IndoorActionItemSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    plan_id: int
    zone: str = Field(..., description="Indoor room zone: 'kitchen', 'bedroom', 'living_area', or 'cleaning'")
    title: str = Field(..., description="Intervention action title")
    description: str = Field(..., description="Details of the room intervention")
    action: str | None = Field(default=None, description="Clear, practical execution instruction")
    rationale: str | None = Field(
        default=None, description="Scientific explanation of particle dynamics/exposure reduction"
    )
    priority: str = Field(..., description="'high', 'medium', or 'low'")
    is_completed: bool = Field(default=False, description="Checklist item completion toggle")
    order_index: int = Field(default=0, description="Order index")


class IndoorGuidancePlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    plan_date: str = Field(..., description="Guidance plan date (YYYY-MM-DD)")
    location_name: str
    ventilation_status: str = Field(
        ...,
        description="Ventilation status: e.g. 'Keep Sealed', 'Brief Cross-Ventilation Window', 'Purifier Recirculation Mode'",
    )
    ventilation_summary: str | None = None
    purifier_strategy_summary: str | None = None
    overall_status: str | None = None
    generation_source: str = Field(..., description="'gemini' or 'rule_based_fallback'")
    environmental_context: dict[str, Any] = Field(default_factory=dict)
    safety_disclosure: str = Field(
        ...,
        description="Modeled guidance disclosure: indicates advice is derived from outdoor data and profile, not indoor sensors",
    )
    total_items: int = 0
    completed_items: int = 0
    completion_percentage: float = 0.0
    items: list[IndoorActionItemSchema] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class IndoorItemUpdatePayload(BaseModel):
    is_completed: bool


class RefreshIndoorRequest(BaseModel):
    location: str | None = Field(default=None, max_length=100)
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
