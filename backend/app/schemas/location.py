from pydantic import BaseModel


class LocationItem(BaseModel):
    name: str
    state: str | None = None
    country: str | None = None
    country_code: str | None = None
    latitude: float
    longitude: float
    display_name: str


class LocationSearchResponse(BaseModel):
    query: str
    count: int
    results: list[LocationItem]
