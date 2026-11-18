import logging
from typing import List
from fastapi import APIRouter, Query, HTTPException, status
from ..schemas.common import ApiResponse
from ..schemas.location import LocationItem, LocationSearchResponse
from ..services.geocoding_service import GeocodingService

logger = logging.getLogger("pavitraair.routers.locations")

router = APIRouter(prefix="/locations", tags=["Locations"])


@router.get(
    "/search",
    response_model=ApiResponse[LocationSearchResponse],
    status_code=status.HTTP_200_OK,
    summary="Search Locations",
    description="Searches global cities with prioritization of Indian urban hubs using Open-Meteo Geocoding API.",
)
async def search_locations(
    query: str = Query(..., min_length=1, max_length=100, description="City name or query text"),
    count: int = Query(default=10, ge=1, le=25, description="Maximum results to return"),
):
    try:
        results = await GeocodingService.search(query=query, count=count)
        items = [LocationItem(**r) for r in results]
        return ApiResponse(
            success=True,
            message=f"Found {len(items)} location match(es) for '{query}'.",
            data=LocationSearchResponse(query=query, count=len(items), results=items),
        )
    except Exception as exc:
        logger.error(f"Error in location search for '{query}': {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Location search service is currently unreachable.",
        )


@router.get(
    "/default",
    response_model=ApiResponse[List[LocationItem]],
    status_code=status.HTTP_200_OK,
    summary="Get Standard Indian Stations",
    description="Returns pre-curated reference monitoring locations across India for instant selection.",
)
def get_default_locations():
    cities = GeocodingService.get_default_locations()
    items = [LocationItem(**c) for c in cities]
    return ApiResponse(
        success=True,
        message="Standard Indian urban monitoring stations retrieved.",
        data=items,
    )
