from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, ConfigDict, Field


class DailyActionItemSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    plan_id: int
    time_slot: str = Field(..., description="'morning', 'afternoon', or 'evening'")
    title: str = Field(..., description="Action item title")
    description: str = Field(..., description="Item details")
    category: str = Field(..., description="Category, e.g. 'commute', 'outdoor_window', 'indoor_air', 'household', 'exercise'")
    priority: str = Field(..., description="'high', 'medium', or 'low'")
    action: Optional[str] = Field(default=None, description="Actionable checklist instruction")
    timing_reason: Optional[str] = Field(default=None, description="Why this timing matters")
    is_completed: bool = Field(default=False, description="Completion toggle state")
    order_index: int = Field(default=0, description="Display order sequence")


class DailyActionPlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    plan_date: str = Field(..., description="Plan date formatted YYYY-MM-DD")
    location_name: str
    summary: Optional[str] = None
    overall_status: Optional[str] = None
    generation_source: str = Field(..., description="'gemini' or 'rule_based_fallback'")
    environmental_context: Dict[str, Any] = Field(default_factory=dict)
    total_items: int = 0
    completed_items: int = 0
    completion_percentage: float = 0.0
    items: List[DailyActionItemSchema] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class ActionItemUpdatePayload(BaseModel):
    is_completed: bool


class GeneratePlanRequest(BaseModel):
    location: Optional[str] = Field(default=None, max_length=100)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)
