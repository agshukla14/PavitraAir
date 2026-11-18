from typing import Optional, List
from pydantic import BaseModel


class LocationItem(BaseModel):
    name: str
    state: Optional[str] = None
    country: Optional[str] = None
    country_code: Optional[str] = None
    latitude: float
    longitude: float
    display_name: str


class LocationSearchResponse(BaseModel):
    query: str
    count: int
    results: List[LocationItem]
