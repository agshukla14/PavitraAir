from typing import Generic, TypeVar, Optional, Any
from pydantic import BaseModel, Field

DataT = TypeVar("DataT")


class ApiResponse(BaseModel, Generic[DataT]):
    """Standard API response container."""
    success: bool = True
    message: str = "Operation completed successfully"
    data: Optional[DataT] = None


class ErrorResponse(BaseModel):
    """Standard API error container."""
    success: bool = False
    message: str
    detail: Optional[Any] = None


class FeatureDeferredResponse(BaseModel):
    """
    Response returned by Phase 1 endpoints for features planned for future phases.
    Clearly communicates phase status and architecture readiness.
    """
    feature_name: str
    status: str = "planned_phase_2"
    message: str = (
        "This feature router and data contract are structured and verified. "
        "Business logic and live model integration will be activated in Phase 2."
    )
    supported_parameters: Optional[dict] = None
