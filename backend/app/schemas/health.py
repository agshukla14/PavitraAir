from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """
    Health check response model providing system vitals.
    """
    status: str = Field(..., description="System operational status (healthy/degraded)")
    app_name: str = Field(..., description="Application name")
    tagline: str = Field(..., description="Product tagline")
    version: str = Field(..., description="Semantic version string")
    environment: str = Field(..., description="Operating environment (development/production)")
    database_connected: bool = Field(..., description="Current database connectivity status")
    database_error: Optional[str] = Field(None, description="Optional diagnostic error if DB is unreachable")
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Server UTC timestamp")
