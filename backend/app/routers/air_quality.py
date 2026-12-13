import logging

from fastapi import APIRouter, HTTPException, Query, status

from app.services.air import DEFAULT_INDIAN_CITIES, AirQualityService, GeocodingService

from ..schemas.air_quality import (
    AirQualityForecastResponse,
    AirQualityHistoryResponse,
    AirQualitySummary,
)
from ..schemas.common import ApiResponse

logger = logging.getLogger("pavitraair.routers.air_quality")

router = APIRouter(prefix="/air-quality", tags=["Air Quality"])


async def _resolve_coordinates(
    latitude: float | None,
    longitude: float | None,
    location: str | None,
) -> tuple[float, float, str]:
    """
    Resolves coordinates from direct parameters or geocodes location string.
    Defaults to New Delhi if unspecified.
    """
    if latitude is not None and longitude is not None:
        loc_name = location or f"Coordinates ({latitude:.3f}, {longitude:.3f})"
        return latitude, longitude, loc_name

    target_name = (location or "New Delhi").strip()

    # Check local reference cities first for instant resolution
    for city in DEFAULT_INDIAN_CITIES:
        if city["name"].lower() in target_name.lower() or target_name.lower() in city["name"].lower():
            return city["latitude"], city["longitude"], city["display_name"]

    # Fallback to geocoding search
    try:
        search_res = await GeocodingService.search(target_name, count=1)
        if search_res:
            first = search_res[0]
            return first["latitude"], first["longitude"], first["display_name"]
    except Exception as e:
        logger.warning(f"Geocoding resolution failed for '{target_name}': {e}")

    # Ultimate fallback to New Delhi
    default_city = DEFAULT_INDIAN_CITIES[0]
    return default_city["latitude"], default_city["longitude"], default_city["display_name"]


@router.get(
    "/current",
    response_model=ApiResponse[AirQualitySummary],
    status_code=status.HTTP_200_OK,
    summary="Get Real-Time Air Quality",
    description="Retrieves live US AQI, particulate concentrations (PM2.5, PM10), gaseous pollutants, and weather context from Open-Meteo.",
)
async def get_current_air_quality(
    latitude: float | None = Query(None, description="Latitude coordinate (-90 to 90)"),
    longitude: float | None = Query(None, description="Longitude coordinate (-180 to 180)"),
    location: str | None = Query(None, description="City or station name e.g. New Delhi"),
    demo: bool = Query(False, description="Enable Smog Day demonstration mode with severe pollution levels"),
):
    try:
        lat, lon, loc_name = await _resolve_coordinates(latitude, longitude, location)
        data = await AirQualityService.get_current_air_quality(
            latitude=lat,
            longitude=lon,
            location_name=loc_name,
            demo=demo,
        )
        return ApiResponse(
            success=True,
            message=f"Live atmospheric air quality retrieved for {loc_name}."
            if not demo
            else f"Smog Day demonstration telemetry loaded for {loc_name}.",
            data=AirQualitySummary(**data),
        )
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as exc:
        logger.error(f"Error fetching current air quality: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Environmental data provider is temporarily unreachable. Please retry shortly.",
        )


@router.get(
    "/forecast",
    response_model=ApiResponse[AirQualityForecastResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Air Quality Forecast",
    description="Retrieves hourly US AQI, PM2.5, and PM10 forecasts up to 5 days into the future.",
)
async def get_air_quality_forecast(
    latitude: float = Query(..., description="Latitude coordinate (-90 to 90)"),
    longitude: float = Query(..., description="Longitude coordinate (-180 to 180)"),
    forecast_days: int = Query(default=5, ge=1, le=5, description="Number of forecast days (1-5)"),
):
    try:
        data = await AirQualityService.get_air_quality_forecast(
            latitude=latitude,
            longitude=longitude,
            forecast_days=forecast_days,
        )
        return ApiResponse(
            success=True,
            message="Hourly atmospheric forecast retrieved successfully.",
            data=AirQualityForecastResponse(**data),
        )
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as exc:
        logger.error(f"Error fetching air quality forecast: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to fetch air quality forecast. Please try again.",
        )


@router.get(
    "/history",
    response_model=ApiResponse[AirQualityHistoryResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Historical Air Quality Trends",
    description="Retrieves historical hourly pollution records (past N days) from atmospheric reanalysis models.",
)
async def get_air_quality_history(
    latitude: float = Query(..., description="Latitude coordinate (-90 to 90)"),
    longitude: float = Query(..., description="Longitude coordinate (-180 to 180)"),
    past_days: int = Query(default=7, ge=1, le=7, description="Number of past days (1-7)"),
):
    try:
        data = await AirQualityService.get_air_quality_history(
            latitude=latitude,
            longitude=longitude,
            past_days=past_days,
        )
        return ApiResponse(
            success=True,
            message="Historical air quality trends retrieved successfully.",
            data=AirQualityHistoryResponse(**data),
        )
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as exc:
        logger.error(f"Error fetching air quality history: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to fetch historical pollution trends. Please try again.",
        )
