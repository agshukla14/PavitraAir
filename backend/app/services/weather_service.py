import logging
import time
from datetime import datetime
from typing import Dict, Any, Optional
import httpx
from ..utils.aqi import degrees_to_compass, map_weather_code

logger = logging.getLogger("pavitraair.weather")

_WEATHER_CACHE: Dict[str, Dict[str, Any]] = {}
CACHE_TTL_SECONDS = 300  # 5 minutes


class WeatherService:
    BASE_URL = "https://api.open-meteo.com/v1/forecast"

    @classmethod
    def _validate_coordinates(cls, lat: float, lon: float) -> None:
        if not (-90.0 <= lat <= 90.0):
            raise ValueError(f"Invalid latitude {lat}. Must be between -90 and 90.")
        if not (-180.0 <= lon <= 180.0):
            raise ValueError(f"Invalid longitude {lon}. Must be between -180 and 180.")

    @classmethod
    async def get_current_weather(cls, latitude: float, longitude: float) -> Dict[str, Any]:
        """
        Retrieves current meteorological metrics from Open-Meteo Forecast API.
        """
        cls._validate_coordinates(latitude, longitude)
        cache_key = f"weather_cur_{round(latitude, 2)}_{round(longitude, 2)}"
        now = time.time()

        if cache_key in _WEATHER_CACHE:
            entry = _WEATHER_CACHE[cache_key]
            if now - entry["timestamp"] < CACHE_TTL_SECONDS:
                return entry["data"]

        params = {
            "latitude": latitude,
            "longitude": longitude,
            "current": [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "weather_code",
                "wind_speed_10m",
                "wind_direction_10m",
            ],
            "timezone": "auto",
        }

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                response = await client.get(cls.BASE_URL, params=params)
                if response.status_code != 200:
                    logger.error(f"Weather API returned status {response.status_code}: {response.text}")
                    raise RuntimeError("External weather provider returned an error.")

                data = response.json()
                current = data.get("current", {})
                weather_info = map_weather_code(current.get("weather_code"))
                wind_dir = current.get("wind_direction_10m")

                result = {
                    "latitude": latitude,
                    "longitude": longitude,
                    "temperature": current.get("temperature_2m"),
                    "apparent_temperature": current.get("apparent_temperature"),
                    "humidity": current.get("relative_humidity_2m"),
                    "wind_speed": current.get("wind_speed_10m"),
                    "wind_direction": wind_dir,
                    "wind_compass": degrees_to_compass(wind_dir),
                    "weather_code": current.get("weather_code"),
                    "weather_description": weather_info["description"],
                    "weather_icon": weather_info["icon"],
                    "recorded_at": current.get("time") or datetime.utcnow().isoformat(),
                    "data_source": "Open-Meteo Weather Forecast API",
                    "data_type": "atmospheric_forecast_model",
                }

                _WEATHER_CACHE[cache_key] = {"data": result, "timestamp": now}
                return result

        except ValueError as ve:
            raise ve
        except Exception as exc:
            logger.error(f"Weather service failed for ({latitude}, {longitude}): {exc}")
            raise RuntimeError(f"Unable to retrieve real-time weather: {str(exc)}")

    @classmethod
    async def get_weather_forecast(
        cls, latitude: float, longitude: float, forecast_days: int = 3
    ) -> Dict[str, Any]:
        """
        Retrieves hourly weather forecast from Open-Meteo Forecast API.
        """
        cls._validate_coordinates(latitude, longitude)
        days = max(1, min(7, forecast_days))
        cache_key = f"weather_fc_{round(latitude, 2)}_{round(longitude, 2)}_{days}"
        now = time.time()

        if cache_key in _WEATHER_CACHE:
            entry = _WEATHER_CACHE[cache_key]
            if now - entry["timestamp"] < CACHE_TTL_SECONDS:
                return entry["data"]

        params = {
            "latitude": latitude,
            "longitude": longitude,
            "hourly": [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "weather_code",
                "wind_speed_10m",
                "wind_direction_10m",
            ],
            "forecast_days": days,
            "timezone": "auto",
        }

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                response = await client.get(cls.BASE_URL, params=params)
                if response.status_code != 200:
                    raise RuntimeError("External weather provider returned an error.")

                data = response.json()
                hourly = data.get("hourly", {})
                times = hourly.get("time", [])
                temps = hourly.get("temperature_2m", [])
                humids = hourly.get("relative_humidity_2m", [])
                winds = hourly.get("wind_speed_10m", [])
                wind_dirs = hourly.get("wind_direction_10m", [])
                codes = hourly.get("weather_code", [])

                items = []
                for i in range(len(times)):
                    w_info = map_weather_code(codes[i] if i < len(codes) else None)
                    w_dir = wind_dirs[i] if i < len(wind_dirs) else None
                    items.append({
                        "time": times[i],
                        "temperature": temps[i] if i < len(temps) else None,
                        "humidity": humids[i] if i < len(humids) else None,
                        "wind_speed": winds[i] if i < len(winds) else None,
                        "wind_direction": w_dir,
                        "wind_compass": degrees_to_compass(w_dir),
                        "weather_code": codes[i] if i < len(codes) else None,
                        "weather_description": w_info["description"],
                    })

                result = {
                    "latitude": latitude,
                    "longitude": longitude,
                    "forecast_days": days,
                    "hourly": items,
                    "data_source": "Open-Meteo Weather Forecast API",
                    "data_type": "atmospheric_forecast_model",
                }

                _WEATHER_CACHE[cache_key] = {"data": result, "timestamp": now}
                return result

        except ValueError as ve:
            raise ve
        except Exception as exc:
            logger.error(f"Weather forecast service failed: {exc}")
            raise RuntimeError(f"Unable to retrieve weather forecast: {str(exc)}")
