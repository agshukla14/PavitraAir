from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class AirQualityRecordBase(BaseModel):
    location: str
    latitude: float | None = None
    longitude: float | None = None
    aqi: int = Field(..., ge=0, le=500)
    aqi_system: str = "US AQI"
    pm25: float = Field(..., ge=0.0)
    pm10: float = Field(..., ge=0.0)
    co: float | None = None
    no2: float | None = None
    so2: float | None = None
    o3: float | None = None
    temperature: float | None = None
    humidity: float | None = None
    wind_speed: float | None = None
    wind_direction: float | None = None
    data_source: str = "Open-Meteo Air Quality API"
    data_type: str = "model_estimate"


class AirQualityRecordCreate(AirQualityRecordBase):
    pass


class AirQualityRecordResponse(AirQualityRecordBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    recorded_at: datetime


class HourlyAirQualityPoint(BaseModel):
    time: str
    us_aqi: int | None = None
    category: str | None = None
    color: str | None = None
    pm25: float | None = None
    pm10: float | None = None


class AirQualitySummary(BaseModel):
    location: str
    latitude: float
    longitude: float
    aqi: int
    aqi_system: str = "US AQI"
    aqi_system_disclaimer: str = (
        "Calculated according to US EPA AQI standards. Distinct from Indian CPCB National Air Quality Index."
    )
    cpcb_aqi: int | None = Field(default=None, description="Indian CPCB National AQI (0-500)")
    cpcb_meta: dict[str, Any] | None = Field(default=None, description="CPCB category and sub-indices")
    caqm_grap: dict[str, Any] | None = Field(
        default=None, description="Commission for Air Quality Management (CAQM) GRAP stage advisory"
    )
    diurnal_windows: dict[str, Any] | None = Field(
        default=None, description="Diurnal smog and ground inversion risk windows"
    )
    category: str
    category_meta: dict[str, Any] | None = None
    pm25: float
    pm10: float
    co: float | None = None
    no2: float | None = None
    so2: float | None = None
    ozone: float | None = None
    temperature: float | None = None
    apparent_temperature: float | None = None
    humidity: float | None = None
    wind_speed: float | None = None
    wind_direction: float | None = None
    wind_compass: str | None = None
    weather_description: str | None = None
    recorded_at: str
    insight: str | None = None
    hourly_forecast: list[dict[str, Any]] | None = None
    is_demo: bool = False
    data_source: str = "Open-Meteo Air Quality API (Copernicus / CAMS / NOAA)"
    data_type: str = "atmospheric_model_estimate"
    attribution: str = "Air quality and weather data by Open-Meteo.com (CC BY 4.0)"


class AirQualityForecastResponse(BaseModel):
    latitude: float
    longitude: float
    forecast_days: int
    hourly: list[HourlyAirQualityPoint]
    aqi_system: str = "US AQI"
    data_source: str = "Open-Meteo Air Quality API"
    data_type: str = "atmospheric_forecast_model"


class AirQualityHistoryResponse(BaseModel):
    latitude: float
    longitude: float
    past_days: int
    hourly: list[HourlyAirQualityPoint]
    aqi_system: str = "US AQI"
    data_source: str = "Open-Meteo Air Quality API"
    data_type: str = "historical_reanalysis_model"
