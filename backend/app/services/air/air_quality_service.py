import logging
import math
import time
from datetime import datetime
from typing import Any

from app.core.cache import BoundedTTLCache
from app.core.http_client import get_http_client
from app.utils.aqi import (
    calculate_cpcb_aqi,
    compute_diurnal_smog_windows,
    generate_air_quality_insight,
    get_caqm_grap_stage,
    get_us_aqi_category,
)

from .weather_service import WeatherService

logger = logging.getLogger("pavitraair.air_quality")

_AIR_QUALITY_CACHE = BoundedTTLCache(max_entries=1000, ttl_seconds=300)
CACHE_TTL_SECONDS = 300  # 5 minutes


class AirQualityService:
    BASE_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"

    @classmethod
    def _validate_coordinates(cls, lat: float, lon: float) -> None:
        if not (-90.0 <= lat <= 90.0):
            raise ValueError(f"Invalid latitude {lat}. Must be between -90 and 90.")
        if not (-180.0 <= lon <= 180.0):
            raise ValueError(f"Invalid longitude {lon}. Must be between -180 and 180.")

    @classmethod
    async def get_current_air_quality(
        cls,
        latitude: float,
        longitude: float,
        location_name: str | None = None,
        demo: bool = False,
    ) -> dict[str, Any]:
        """
        Retrieves real-time atmospheric air quality data from Open-Meteo.
        Includes US AQI, CPCB AQI, PM2.5, PM10, CO, NO2, SO2, Ozone, and weather parameters.
        When demo=True, returns synthetic 'Smog Day' hazardous emergency scenario telemetry.
        """
        cls._validate_coordinates(latitude, longitude)

        if demo:
            us_aqi_val = 385
            pm25_val = 335.0
            pm10_val = 480.0
            aqi_meta = get_us_aqi_category(us_aqi_val)
            cpcb_meta = calculate_cpcb_aqi(pm25_val, pm10_val)
            effective_aqi = cpcb_meta.get("cpcb_aqi") or us_aqi_val
            caqm_grap = get_caqm_grap_stage(effective_aqi)
            now_str = datetime.utcnow().isoformat()

            hourly_demo = []
            for h in range(24):
                sim_aqi = max(310, min(420, int(us_aqi_val + 20 * math.sin(h / 3.0))))
                hourly_demo.append(
                    {
                        "time": f"{now_str[:10]}T{h:02d}:00",
                        "us_aqi": sim_aqi,
                        "pm25": round(sim_aqi * 0.85, 1),
                        "pm10": round(sim_aqi * 1.25, 1),
                    }
                )

            diurnal_windows = compute_diurnal_smog_windows(hourly_demo)

            return {
                "location": f"{location_name or 'New Delhi'} (Smog Day Demo)",
                "latitude": latitude,
                "longitude": longitude,
                "aqi": us_aqi_val,
                "aqi_system": "US AQI",
                "aqi_system_disclaimer": "Calculated according to US EPA AQI standards. Distinct from Indian CPCB National Air Quality Index.",
                "cpcb_aqi": cpcb_meta.get("cpcb_aqi"),
                "cpcb_meta": cpcb_meta,
                "caqm_grap": caqm_grap,
                "diurnal_windows": diurnal_windows,
                "category": aqi_meta["category"],
                "category_meta": aqi_meta,
                "pm25": pm25_val,
                "pm10": pm10_val,
                "co": 2850.0,
                "no2": 118.0,
                "so2": 42.0,
                "ozone": 24.0,
                "temperature": 16.5,
                "apparent_temperature": 15.0,
                "humidity": 84.0,
                "wind_speed": 3.0,
                "wind_direction": 290.0,
                "wind_compass": "WNW",
                "weather_description": "Dense Smog & Haze",
                "recorded_at": now_str,
                "insight": "CRITICAL SMOG ALERT: Severe particulate smog event active. Outdoor air is Hazardous. Seal windows, keep HEPA purifiers running on maximum, and avoid all outdoor physical exertion.",
                "hourly_forecast": hourly_demo,
                "is_demo": True,
                "data_source": "Smog Day Synthetic Emergency Simulation",
                "data_type": "demonstration_scenario",
                "attribution": "PavitraAir Environmental Simulation Engine",
            }

        cache_key = f"aq_cur_{round(latitude, 2)}_{round(longitude, 2)}"
        now = time.time()

        if cache_key in _AIR_QUALITY_CACHE:
            entry = _AIR_QUALITY_CACHE[cache_key]
            if now - entry["timestamp"] < CACHE_TTL_SECONDS:
                res = dict(entry["data"])
                if location_name:
                    res["location"] = location_name
                return res

        params = {
            "latitude": latitude,
            "longitude": longitude,
            "current": [
                "us_aqi",
                "pm2_5",
                "pm10",
                "carbon_monoxide",
                "nitrogen_dioxide",
                "sulphur_dioxide",
                "ozone",
            ],
            "hourly": ["us_aqi", "pm2_5", "pm10"],
            "forecast_days": 2,
            "timezone": "auto",
        }

        try:
            client = get_http_client()
            response = await client.get(cls.BASE_URL, params=params)
            if response.status_code != 200:
                logger.error(f"Open-Meteo AQ API returned {response.status_code}: {response.text}")
                raise RuntimeError("External air quality provider returned an error.")

            data = response.json()
            current = data.get("current", {})
            us_aqi_val = current.get("us_aqi")
            pm25_val = current.get("pm2_5")
            pm10_val = current.get("pm10")
            co_val = current.get("carbon_monoxide")
            no2_val = current.get("nitrogen_dioxide")
            so2_val = current.get("sulphur_dioxide")
            o3_val = current.get("ozone")

            # Retrieve supplemental weather context (temperature, humidity, wind)
            weather_ctx = None
            try:
                weather_ctx = await WeatherService.get_current_weather(latitude, longitude)
            except Exception as we:
                logger.warning(f"Could not fetch weather supplement: {we}")

            # AQI category and health interpretation
            aqi_meta = get_us_aqi_category(us_aqi_val)
            cpcb_meta = calculate_cpcb_aqi(pm25_val, pm10_val)

            # Generate rule-based natural language insight
            insight = generate_air_quality_insight(
                aqi=us_aqi_val,
                pm25=pm25_val,
                pm10=pm10_val,
                category=aqi_meta["category"],
                wind_speed=weather_ctx.get("wind_speed") if weather_ctx else None,
            )

            # Format hourly forecast points (next 24 hours)
            hourly = data.get("hourly", {})
            times = hourly.get("time", [])
            h_aqi = hourly.get("us_aqi", [])
            h_pm25 = hourly.get("pm2_5", [])
            h_pm10 = hourly.get("pm10", [])

            hourly_forecast: list[dict[str, Any]] = []
            for i in range(min(24, len(times))):
                hourly_forecast.append(
                    {
                        "time": times[i],
                        "us_aqi": h_aqi[i] if i < len(h_aqi) else None,
                        "pm25": h_pm25[i] if i < len(h_pm25) else None,
                        "pm10": h_pm10[i] if i < len(h_pm10) else None,
                    }
                )

            effective_aqi = cpcb_meta.get("cpcb_aqi") or us_aqi_val
            caqm_grap = get_caqm_grap_stage(effective_aqi)
            diurnal_windows = compute_diurnal_smog_windows(hourly_forecast)

            result = {
                "location": location_name or f"Lat: {latitude:.4f}, Lon: {longitude:.4f}",
                "latitude": latitude,
                "longitude": longitude,
                "aqi": us_aqi_val if us_aqi_val is not None else 0,
                "aqi_system": "US AQI",
                "aqi_system_disclaimer": "Calculated according to US EPA AQI standards. Distinct from Indian CPCB National Air Quality Index.",
                "cpcb_aqi": cpcb_meta.get("cpcb_aqi"),
                "cpcb_meta": cpcb_meta,
                "caqm_grap": caqm_grap,
                "diurnal_windows": diurnal_windows,
                "category": aqi_meta["category"],
                "category_meta": aqi_meta,
                "pm25": pm25_val if pm25_val is not None else 0.0,
                "pm10": pm10_val if pm10_val is not None else 0.0,
                "co": co_val,
                "no2": no2_val,
                "so2": so2_val,
                "ozone": o3_val,
                "temperature": weather_ctx.get("temperature", 24.0) if weather_ctx else 24.0,
                "apparent_temperature": weather_ctx.get("apparent_temperature") if weather_ctx else None,
                "humidity": weather_ctx.get("humidity", 50.0) if weather_ctx else 50.0,
                "wind_speed": weather_ctx.get("wind_speed", 10.0) if weather_ctx else 10.0,
                "wind_direction": weather_ctx.get("wind_direction") if weather_ctx else None,
                "wind_compass": weather_ctx.get("wind_compass", "NW") if weather_ctx else "NW",
                "weather_description": weather_ctx.get("weather_description", "Partly Cloudy")
                if weather_ctx
                else "Clear",
                "recorded_at": current.get("time") or datetime.utcnow().isoformat(),
                "insight": insight,
                "hourly_forecast": hourly_forecast,
                "is_demo": False,
                "data_source": "Open-Meteo Air Quality API (Copernicus / CAMS / NOAA)",
                "data_type": "atmospheric_model_estimate",
                "attribution": "Air quality and weather data by Open-Meteo.com (CC BY 4.0)",
            }

            _AIR_QUALITY_CACHE[cache_key] = {"data": result, "timestamp": now}
            return result

        except ValueError as ve:
            raise ve
        except Exception as exc:
            logger.error(f"Air quality service failed for ({latitude}, {longitude}): {exc}")
            raise RuntimeError(f"Unable to retrieve air quality data: {str(exc)}")

    @classmethod
    async def get_air_quality_forecast(
        cls,
        latitude: float,
        longitude: float,
        forecast_days: int = 5,
    ) -> dict[str, Any]:
        """
        Retrieves hourly air quality forecast for up to 5 days.
        """
        cls._validate_coordinates(latitude, longitude)
        days = max(1, min(5, forecast_days))
        cache_key = f"aq_fc_{round(latitude, 2)}_{round(longitude, 2)}_{days}"
        now = time.time()

        if cache_key in _AIR_QUALITY_CACHE:
            entry = _AIR_QUALITY_CACHE[cache_key]
            if now - entry["timestamp"] < CACHE_TTL_SECONDS:
                return entry["data"]

        params = {
            "latitude": latitude,
            "longitude": longitude,
            "hourly": [
                "us_aqi",
                "pm2_5",
                "pm10",
                "carbon_monoxide",
                "nitrogen_dioxide",
                "sulphur_dioxide",
                "ozone",
            ],
            "forecast_days": days,
            "timezone": "auto",
        }

        try:
            client = get_http_client()
            response = await client.get(cls.BASE_URL, params=params)
            if response.status_code != 200:
                raise RuntimeError("External air quality provider returned an error.")

            data = response.json()
            hourly = data.get("hourly", {})
            times = hourly.get("time", [])
            aqis = hourly.get("us_aqi", [])
            pm25s = hourly.get("pm2_5", [])
            pm10s = hourly.get("pm10", [])

            items = []
            for i in range(len(times)):
                val_aqi = aqis[i] if i < len(aqis) else None
                cat = get_us_aqi_category(val_aqi)
                items.append(
                    {
                        "time": times[i],
                        "us_aqi": val_aqi,
                        "category": cat["category"],
                        "color": cat["color"],
                        "pm25": pm25s[i] if i < len(pm25s) else None,
                        "pm10": pm10s[i] if i < len(pm10s) else None,
                    }
                )

            result = {
                "latitude": latitude,
                "longitude": longitude,
                "forecast_days": days,
                "hourly": items,
                "aqi_system": "US AQI",
                "data_source": "Open-Meteo Air Quality API",
                "data_type": "atmospheric_forecast_model",
            }

            _AIR_QUALITY_CACHE[cache_key] = {"data": result, "timestamp": now}
            return result

        except ValueError as ve:
            raise ve
        except Exception as exc:
            logger.error(f"Air quality forecast failed: {exc}")
            raise RuntimeError(f"Unable to retrieve air quality forecast: {str(exc)}")

    @classmethod
    async def get_air_quality_history(
        cls,
        latitude: float,
        longitude: float,
        past_days: int = 7,
    ) -> dict[str, Any]:
        """
        Retrieves historical air quality information (past N days) from Open-Meteo reanalysis/forecast records.
        """
        cls._validate_coordinates(latitude, longitude)
        days = max(1, min(7, past_days))
        cache_key = f"aq_hist_{round(latitude, 2)}_{round(longitude, 2)}_{days}"
        now = time.time()

        if cache_key in _AIR_QUALITY_CACHE:
            entry = _AIR_QUALITY_CACHE[cache_key]
            if now - entry["timestamp"] < CACHE_TTL_SECONDS:
                return entry["data"]

        params = {
            "latitude": latitude,
            "longitude": longitude,
            "hourly": ["us_aqi", "pm2_5", "pm10"],
            "past_days": days,
            "forecast_days": 1,  # include today
            "timezone": "auto",
        }

        try:
            client = get_http_client()
            response = await client.get(cls.BASE_URL, params=params)
            if response.status_code != 200:
                raise RuntimeError("External air quality provider returned an error.")

            data = response.json()
            hourly = data.get("hourly", {})
            times = hourly.get("time", [])
            aqis = hourly.get("us_aqi", [])
            pm25s = hourly.get("pm2_5", [])
            pm10s = hourly.get("pm10", [])

            items = []
            for i in range(len(times)):
                val_aqi = aqis[i] if i < len(aqis) else None
                cat = get_us_aqi_category(val_aqi)
                items.append(
                    {
                        "time": times[i],
                        "us_aqi": val_aqi,
                        "category": cat["category"],
                        "color": cat["color"],
                        "pm25": pm25s[i] if i < len(pm25s) else None,
                        "pm10": pm10s[i] if i < len(pm10s) else None,
                    }
                )

            result = {
                "latitude": latitude,
                "longitude": longitude,
                "past_days": days,
                "hourly": items,
                "aqi_system": "US AQI",
                "data_source": "Open-Meteo Air Quality API",
                "data_type": "historical_reanalysis_model",
            }

            _AIR_QUALITY_CACHE[cache_key] = {"data": result, "timestamp": now}
            return result

        except ValueError as ve:
            raise ve
        except Exception as exc:
            logger.error(f"Air quality history failed: {exc}")
            raise RuntimeError(f"Unable to retrieve air quality history: {str(exc)}")
