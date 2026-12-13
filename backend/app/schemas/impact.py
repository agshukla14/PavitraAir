from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class EmissionFactorItem(BaseModel):
    mode_key: str
    display_name: str
    factor_kg_co2_per_km: float
    description: str
    source_url: str | None = None
    is_assumption: bool = False


class ModeComparisonItem(BaseModel):
    mode_key: str
    display_name: str
    category: str  # 'private_motor', 'shared_electric', 'public_transit', 'active_mobility'
    factor_kg_co2_per_km: float
    weekly_co2_kg: float
    annual_co2_kg: float
    potential_annual_savings_kg: float
    is_user_baseline: bool = False


class UserBaselineFootprint(BaseModel):
    baseline_mode: str
    baseline_display_name: str
    one_way_km: float
    weekly_km: float
    weekly_co2_kg: float
    monthly_co2_kg: float
    annual_co2_kg: float


class SustainabilityActionLogSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    action_type: str
    title: str
    baseline_mode: str
    switched_mode: str
    distance_km: float
    co2_saved_kg: float
    note: str | None = None
    logged_at: datetime
    created_at: datetime


class ImpactSummaryResponse(BaseModel):
    baseline: UserBaselineFootprint
    mode_comparisons: list[ModeComparisonItem]
    total_co2_saved_kg: float
    total_distance_km: float
    total_actions_logged: int
    tree_seedlings_equivalent: float
    recent_logs: list[SustainabilityActionLogSchema]
    methodology_disclosure: str
    scientific_distinction_note: str


class LogActionRequest(BaseModel):
    action_type: str | None = Field(default="commute_switch", max_length=50)
    title: str | None = Field(default=None, max_length=100)
    baseline_mode: str = Field(..., max_length=50, description="E.g. 'petrol_car', 'two_wheeler', 'diesel_car'")
    switched_mode: str = Field(
        ...,
        max_length=50,
        description="E.g. 'metro_rail', 'diesel_bus', 'cycling', 'walking', 'electric_vehicle', 'carpool'",
    )
    distance_km: float = Field(..., gt=0.0, le=500.0, description="Trip distance in kilometers")
    note: str | None = Field(default=None, max_length=500)
