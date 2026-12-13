from datetime import datetime
from typing import Any, Literal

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
    time_period: str | None = Field(default=None, description="E.g. 'Morning commute', 'Today', 'Evening'")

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
    latitude: float | None = None
    longitude: float | None = None
    aqi: int | None = None
    aqi_category: str | None = None
    pm25: float | None = None
    pm10: float | None = None
    aqi_source: str = "Open-Meteo"
    aqi_standard: str = "US AQI (EPA Breakpoints)"
    weather_description: str | None = None
    temperature: float | None = None
    humidity: float | None = None
    wind_speed: float | None = None
    wind_compass: str | None = None
    generated_at: str


class PersonalizedRecommendationsResponse(BaseModel):
    summary: str = Field(..., description="Personalized 1-2 sentence environmental summary")
    overall_status: str = Field(..., description="Status summary: good, moderate, sensitive, unhealthy, hazardous")
    recommendations: list[RecommendationItem] = Field(..., min_length=1, max_length=6)
    generation_source: str = Field(..., description="'gemini' or 'rule_based_fallback'")
    data_context: DataContext
    limitations: list[str] = Field(default_factory=list)


class RecommendationHistoryItem(BaseModel):
    id: int
    user_id: int
    summary: str | None = None
    generation_source: str
    recommendations: list[RecommendationItem]
    environmental_context: dict[str, Any] | None = None
    created_at: datetime


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=1000)
    history: list[dict[str, str]] | None = Field(default_factory=list)
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    location: str | None = Field(default=None, max_length=120)
    language: str | None = Field(default="en", description="Preferred response language ('en', 'hi', 'gu')")

    @field_validator("history")
    @classmethod
    def validate_history(cls, v: list[dict[str, str]] | None) -> list[dict[str, str]]:
        if not v:
            return []
        validated = []
        # Limit to the last 10 items
        for item in v[-10:]:
            if not isinstance(item, dict):
                raise ValueError("Each history entry must be an object with 'role' and 'content'.")
            role = str(item.get("role", "")).lower().strip()
            # Allowed roles: user or assistant/model. NEVER allow system-style roles.
            if role not in {"user", "assistant", "model"}:
                raise ValueError(
                    f"Invalid chat history role '{role}'. Only 'user', 'assistant', or 'model' roles are allowed."
                )
            content = str(item.get("content", ""))[:1000]
            validated.append({"role": role, "content": content})
        return validated


class ChatResponse(BaseModel):
    reply: str
    generation_source: str  # 'gemini' or 'rule_based_fallback'
    context_used: dict[str, Any]
    timestamp: str
    resolved_location: str | None = None
    resolution_mode: str | None = None


class RecommendationProviderStatus(BaseModel):
    provider: str
    model: str
    is_configured: bool
    fallback_available: bool = True
    features: list[str]
    last_gemini_call_succeeded: bool | None = None
    last_gemini_error: str | None = None
