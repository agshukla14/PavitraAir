from pydantic import BaseModel


class WeatherCurrentResponse(BaseModel):
    latitude: float
    longitude: float
    temperature: float | None = None
    apparent_temperature: float | None = None
    humidity: float | None = None
    wind_speed: float | None = None
    wind_direction: float | None = None
    wind_compass: str | None = None
    weather_code: int | None = None
    weather_description: str = "Unknown"
    weather_icon: str = "cloud"
    recorded_at: str
    data_source: str = "Open-Meteo Weather Forecast API"
    data_type: str = "atmospheric_forecast_model"


class HourlyWeatherPoint(BaseModel):
    time: str
    temperature: float | None = None
    humidity: float | None = None
    wind_speed: float | None = None
    wind_direction: float | None = None
    wind_compass: str | None = None
    weather_code: int | None = None
    weather_description: str | None = None


class WeatherForecastResponse(BaseModel):
    latitude: float
    longitude: float
    forecast_days: int
    hourly: list[HourlyWeatherPoint]
    data_source: str = "Open-Meteo Weather Forecast API"
    data_type: str = "atmospheric_forecast_model"
