import logging
from fastapi import APIRouter, Query, HTTPException, status
from ..schemas.common import ApiResponse
from ..schemas.weather import WeatherCurrentResponse, WeatherForecastResponse
from ..services.weather_service import WeatherService

logger = logging.getLogger("pavitraair.routers.weather")

router = APIRouter(prefix="/weather", tags=["Weather"])


@router.get(
    "/current",
    response_model=ApiResponse[WeatherCurrentResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Real-Time Weather",
    description="Retrieves current ambient temperature, apparent temperature, relative humidity, wind speed, wind direction, and weather condition.",
)
async def get_current_weather(
    latitude: float = Query(..., description="Latitude coordinate (-90 to 90)"),
    longitude: float = Query(..., description="Longitude coordinate (-180 to 180)"),
):
    try:
        data = await WeatherService.get_current_weather(latitude=latitude, longitude=longitude)
        return ApiResponse(
            success=True,
            message="Live weather metrics retrieved.",
            data=WeatherCurrentResponse(**data),
        )
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as exc:
        logger.error(f"Error fetching current weather: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Weather service is temporarily unavailable. Please retry shortly.",
        )


@router.get(
    "/forecast",
    response_model=ApiResponse[WeatherForecastResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Hourly Weather Forecast",
    description="Retrieves hourly forecast metrics for temperature, humidity, wind, and sky conditions.",
)
async def get_weather_forecast(
    latitude: float = Query(..., description="Latitude coordinate (-90 to 90)"),
    longitude: float = Query(..., description="Longitude coordinate (-180 to 180)"),
    forecast_days: int = Query(default=3, ge=1, le=7, description="Number of forecast days (1-7)"),
):
    try:
        data = await WeatherService.get_weather_forecast(
            latitude=latitude,
            longitude=longitude,
            forecast_days=forecast_days,
        )
        return ApiResponse(
            success=True,
            message="Hourly weather forecast retrieved successfully.",
            data=WeatherForecastResponse(**data),
        )
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as exc:
        logger.error(f"Error fetching weather forecast: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to fetch weather forecast. Please retry shortly.",
        )
