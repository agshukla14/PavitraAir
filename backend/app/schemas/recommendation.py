from datetime import datetime
from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator


CategoryType = Literal[
    "outdoor_safety",
    "indoor_air_quality",
    "transportation",
    "daily_lifestyle",
    "sustainable_living",
    "household_protection",
]

PriorityType = Literal["high", "medium", "low"]
DifficultyType = Literal["easy", "moderate", "challenging"]


class RecommendationItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str = Field(..., description="Unique recommendation identifier")
    title: str = Field(..., min_length=3, max_length=150)
    description: str = Field(..., min_length=10)
    category: str = Field(
        ...,
        description="Category: outdoor_safety, indoor_air_quality, transportation, daily_lifestyle, sustainable_living, household_protection",
    )
    priority: str = Field(..., description="Priority: high, medium, low")
    action: str = Field(..., min_length=5, description="Clear, practical action to take")
    reason: str = Field(..., min_length=5, description="Trigger reason and environmental cause")
    personalization: str = Field(..., min_length=5, description="Why this is specific to user's lifestyle/household")
    environmental_context: str = Field(..., description="AQI and meteorological context")
    difficulty: str = Field(default="easy", description="Implementation difficulty: easy, moderate, challenging")
    expected_benefit: str = Field(..., description="Practical benefit without unvalidated clinical claims")
    time_period: Optional[str] = Field(default=None, description="E.g. 'Morning commute', 'Today', 'Evening'")

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        valid = {
            "outdoor_safety",
            "indoor_air_quality",
            "transportation",
            "daily_lifestyle",
            "sustainable_living",
            "household_protection",
        }
        normalized = v.lower().strip().replace(" ", "_")
        if normalized not in valid:
            return "daily_lifestyle"
        return normalized

    @field_validator("priority")
    @classmethod
    def validate_priority(cls, v: str) -> str:
        normalized = v.lower().strip()
        if normalized not in {"high", "medium", "low"}:
            return "medium"
        return normalized

    @field_validator("difficulty")
    @classmethod
    def validate_difficulty(cls, v: str) -> str:
        normalized = v.lower().strip()
        if normalized not in {"easy", "moderate", "challenging"}:
            return "easy"
        return normalized


class DataContext(BaseModel):
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    aqi: Optional[int] = None
    aqi_category: Optional[str] = None
    pm25: Optional[float] = None
    pm10: Optional[float] = None
    aqi_source: str = "Open-Meteo"
    aqi_standard: str = "US AQI (EPA Breakpoints)"
    weather_description: Optional[str] = None
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    wind_speed: Optional[float] = None
    wind_compass: Optional[str] = None
    generated_at: str


class PersonalizedRecommendationsResponse(BaseModel):
    summary: str = Field(..., description="Personalized 1-2 sentence environmental summary")
    overall_status: str = Field(..., description="Status summary: good, moderate, sensitive, unhealthy, hazardous")
    recommendations: List[RecommendationItem] = Field(..., min_length=1, max_length=6)
    generation_source: str = Field(..., description="'gemini' or 'rule_based_fallback'")
    data_context: DataContext
    limitations: List[str] = Field(default_factory=list)


class RecommendationHistoryItem(BaseModel):
    id: int
    user_id: int
    summary: Optional[str] = None
    generation_source: str
    recommendations: List[RecommendationItem]
    environmental_context: Optional[Dict[str, Any]] = None
    created_at: datetime


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=1000)
    history: Optional[List[Dict[str, str]]] = Field(default_factory=list)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)
    location: Optional[str] = Field(default=None)


class ChatResponse(BaseModel):
    reply: str
    generation_source: str  # 'gemini' or 'rule_based_fallback'
    context_used: Dict[str, Any]
    timestamp: str
    resolved_location: Optional[str] = None
    resolution_mode: Optional[str] = None


class RecommendationProviderStatus(BaseModel):
    provider: str
    model: str
    is_configured: bool
    fallback_available: bool = True
    features: List[str]
