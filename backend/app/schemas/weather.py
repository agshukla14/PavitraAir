from typing import Optional, List, Dict, Any
from pydantic import BaseModel


class WeatherCurrentResponse(BaseModel):
    latitude: float
    longitude: float
    temperature: Optional[float] = None
    apparent_temperature: Optional[float] = None
    humidity: Optional[float] = None
    wind_speed: Optional[float] = None
    wind_direction: Optional[float] = None
    wind_compass: Optional[str] = None
    weather_code: Optional[int] = None
    weather_description: str = "Unknown"
    weather_icon: str = "cloud"
    recorded_at: str
    data_source: str = "Open-Meteo Weather Forecast API"
    data_type: str = "atmospheric_forecast_model"


class HourlyWeatherPoint(BaseModel):
    time: str
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    wind_speed: Optional[float] = None
    wind_direction: Optional[float] = None
    wind_compass: Optional[str] = None
    weather_code: Optional[int] = None
    weather_description: Optional[str] = None


class WeatherForecastResponse(BaseModel):
    latitude: float
    longitude: float
    forecast_days: int
    hourly: List[HourlyWeatherPoint]
    data_source: str = "Open-Meteo Weather Forecast API"
    data_type: str = "atmospheric_forecast_model"
