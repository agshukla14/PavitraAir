from typing import Any, Generic, TypeVar

from pydantic import BaseModel

DataT = TypeVar("DataT")


class ApiResponse(BaseModel, Generic[DataT]):
    """Standard API response container."""

    success: bool = True
    message: str = "Operation completed successfully"
    data: DataT | None = None


class ErrorResponse(BaseModel):
    """Standard API error container."""

    success: bool = False
    message: str
    detail: Any | None = None
