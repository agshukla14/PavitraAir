from pydantic import BaseModel


class GeminiRecItemOutput(BaseModel):
    id: str | None = None
    title: str
    description: str
    category: str
    priority: str
    action: str
    reason: str
    personalization: str
    environmental_context: str
    difficulty: str
    expected_benefit: str
    time_period: str | None = None


class GeminiRecsResponse(BaseModel):
    summary: str
    overall_status: str
    recommendations: list[GeminiRecItemOutput]
    limitations: list[str] | None = None


class GeminiActionItemOutput(BaseModel):
    time_slot: str
    category: str
    title: str
    description: str
    action: str
    timing_reason: str
    priority: str


class GeminiDailyPlanResponse(BaseModel):
    summary: str
    overall_status: str
    items: list[GeminiActionItemOutput]


class GeminiIndoorItemOutput(BaseModel):
    zone: str
    title: str
    description: str
    action: str
    rationale: str
    priority: str


class GeminiIndoorPlanResponse(BaseModel):
    ventilation_status: str
    ventilation_summary: str
    purifier_strategy_summary: str
    overall_status: str
    safety_disclosure: str
    items: list[GeminiIndoorItemOutput]
