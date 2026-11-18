from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict, Field


class AirQualityRecordBase(BaseModel):
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    aqi: int = Field(..., ge=0, le=500)
    aqi_system: str = "US AQI"
    pm25: float = Field(..., ge=0.0)
    pm10: float = Field(..., ge=0.0)
    co: Optional[float] = None
    no2: Optional[float] = None
    so2: Optional[float] = None
    o3: Optional[float] = None
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    wind_speed: Optional[float] = None
    wind_direction: Optional[float] = None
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
    us_aqi: Optional[int] = None
    category: Optional[str] = None
    color: Optional[str] = None
    pm25: Optional[float] = None
    pm10: Optional[float] = None


class AirQualitySummary(BaseModel):
    location: str
    latitude: float
    longitude: float
    aqi: int
    aqi_system: str = "US AQI"
    aqi_system_disclaimer: str = (
        "Calculated according to US EPA AQI standards. "
        "Distinct from Indian CPCB National Air Quality Index."
    )
    category: str
    category_meta: Optional[Dict[str, Any]] = None
    pm25: float
    pm10: float
    co: Optional[float] = None
    no2: Optional[float] = None
    so2: Optional[float] = None
    ozone: Optional[float] = None
    temperature: Optional[float] = None
    apparent_temperature: Optional[float] = None
    humidity: Optional[float] = None
    wind_speed: Optional[float] = None
    wind_direction: Optional[float] = None
    wind_compass: Optional[str] = None
    weather_description: Optional[str] = None
    recorded_at: str
    insight: Optional[str] = None
    hourly_forecast: Optional[List[Dict[str, Any]]] = None
    is_demo: bool = False
    data_source: str = "Open-Meteo Air Quality API (Copernicus / CAMS / NOAA)"
    data_type: str = "atmospheric_model_estimate"
    attribution: str = "Air quality and weather data by Open-Meteo.com (CC BY 4.0)"


class AirQualityForecastResponse(BaseModel):
    latitude: float
    longitude: float
    forecast_days: int
    hourly: List[HourlyAirQualityPoint]
    aqi_system: str = "US AQI"
    data_source: str = "Open-Meteo Air Quality API"
    data_type: str = "atmospheric_forecast_model"


class AirQualityHistoryResponse(BaseModel):
    latitude: float
    longitude: float
    past_days: int
    hourly: List[HourlyAirQualityPoint]
    aqi_system: str = "US AQI"
    data_source: str = "Open-Meteo Air Quality API"
    data_type: str = "historical_reanalysis_model"
