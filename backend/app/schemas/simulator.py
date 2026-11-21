from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class SimulatorScenarioRequest(BaseModel):
    baseline_mode: str = Field(
        default="petrol_car",
        max_length=50,
        description="E.g. 'petrol_car', 'diesel_car', 'two_wheeler', 'carpool', 'electric_vehicle', 'diesel_bus', 'metro_rail', 'cycling', 'walking'",
    )
    target_mode: str = Field(
        default="metro_rail",
        max_length=50,
        description="E.g. 'metro_rail', 'diesel_bus', 'electric_vehicle', 'carpool', 'cycling', 'walking', 'two_wheeler', 'petrol_car'",
    )
    one_way_distance_km: float = Field(
        default=12.0,
        gt=0.1,
        le=200.0,
        description="One-way commute distance in kilometers",
    )
    working_days_per_week: int = Field(
        default=5,
        ge=1,
        le=7,
        description="Total working days per week",
    )
    wfh_days_per_week: int = Field(
        default=0,
        ge=0,
        le=7,
        description="Work from home days per week (must not exceed working days)",
    )
    peak_traffic_avoidance: bool = Field(
        default=False,
        description="Whether commuting timing avoids morning/evening rush hour smog peaks",
    )
    location_name: Optional[str] = Field(default=None, max_length=100)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)


class CarbonOutcome(BaseModel):
    baseline_weekly_co2_kg: float
    simulated_weekly_co2_kg: float
    baseline_monthly_co2_kg: float
    simulated_monthly_co2_kg: float
    baseline_annual_co2_kg: float
    simulated_annual_co2_kg: float
    weekly_co2_saved_kg: float
    annual_co2_saved_kg: float
    percentage_co2_reduction: float
    tree_seedlings_equivalent: float


class CostOutcome(BaseModel):
    baseline_cost_per_km_inr: float
    target_cost_per_km_inr: float
    baseline_monthly_cost_inr: float
    simulated_monthly_cost_inr: float
    baseline_annual_cost_inr: float
    simulated_annual_cost_inr: float
    monthly_cost_savings_inr: float
    annual_cost_savings_inr: float
    percentage_cost_reduction: float
    cost_disclaimer: str


class ExposureOutcome(BaseModel):
    exposure_level: str  # 'minimal_risk', 'low_risk', 'moderate_risk', 'elevated_risk', 'high_risk'
    exposure_badge: str
    exposure_title: str
    exposure_warning: str
    health_recommendation: str
    peak_traffic_benefit: Optional[str] = None
    current_city_aqi: Optional[int] = None
    current_city_pm25: Optional[float] = None
    current_aqi_category: Optional[str] = None
    inhalation_factor_comparison: str


class AssumptionItem(BaseModel):
    parameter: str
    value: str
    unit: str
    basis: str


class ScenarioPreset(BaseModel):
    id: str
    title: str
    description: str
    target_mode: str
    wfh_days_per_week: int
    peak_traffic_avoidance: bool
    badge: str


class SimulatorRunResponse(BaseModel):
    scenario_inputs: SimulatorScenarioRequest
    baseline_display_name: str
    target_display_name: str
    in_office_days_per_week: int
    baseline_weekly_km: float
    simulated_weekly_km: float
    carbon: CarbonOutcome
    cost: CostOutcome
    exposure: ExposureOutcome
    assumptions: List[AssumptionItem]
    methodology_notes: str
    transition_advice: str
    generation_source: str  # 'gemini' | 'rule_based_fallback'


class SimulatorDefaultsResponse(BaseModel):
    baseline_mode: str
    target_mode: str
    one_way_distance_km: float
    working_days_per_week: int
    wfh_days_per_week: int
    peak_traffic_avoidance: bool
    user_occupation: Optional[str] = None
    user_city: Optional[str] = None
    current_aqi: Optional[int] = None
    current_pm25: Optional[float] = None
    current_aqi_category: Optional[str] = None
    presets: List[ScenarioPreset]
    available_modes: List[Dict[str, Any]]
