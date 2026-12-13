from typing import Any

from .cpcb_aqi import (  # noqa: F401
    calculate_cpcb_aqi,
    compute_diurnal_smog_windows,
    get_caqm_grap_stage,
)


def degrees_to_compass(degrees: float | None) -> str:
    """
    Converts meteorological wind direction in degrees (0-360) to 16-point compass direction.
    """
    if degrees is None:
        return "N/A"
    directions = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
    idx = int((degrees + 11.25) / 22.5) % 16
    return directions[idx]


def map_weather_code(code: int | None) -> dict[str, str]:
    """
    Maps WMO weather interpretation code to readable condition text and icon identifier.
    """
    if code is None:
        return {"description": "Unknown", "condition": "unknown", "icon": "cloud"}

    wmo_map: dict[int, dict[str, str]] = {
        0: {"description": "Clear Sky", "condition": "clear", "icon": "sun"},
        1: {"description": "Mainly Clear", "condition": "mostly_clear", "icon": "sun"},
        2: {"description": "Partly Cloudy", "condition": "partly_cloudy", "icon": "cloud-sun"},
        3: {"description": "Overcast", "condition": "overcast", "icon": "cloud"},
        45: {"description": "Fog", "condition": "fog", "icon": "cloud-fog"},
        48: {"description": "Depositing Rime Fog", "condition": "fog", "icon": "cloud-fog"},
        51: {"description": "Light Drizzle", "condition": "drizzle", "icon": "cloud-drizzle"},
        53: {"description": "Moderate Drizzle", "condition": "drizzle", "icon": "cloud-drizzle"},
        55: {"description": "Dense Drizzle", "condition": "drizzle", "icon": "cloud-drizzle"},
        56: {"description": "Light Freezing Drizzle", "condition": "drizzle", "icon": "cloud-snow"},
        57: {"description": "Dense Freezing Drizzle", "condition": "drizzle", "icon": "cloud-snow"},
        61: {"description": "Slight Rain", "condition": "rain", "icon": "cloud-rain"},
        63: {"description": "Moderate Rain", "condition": "rain", "icon": "cloud-rain"},
        65: {"description": "Heavy Rain", "condition": "rain", "icon": "cloud-rain"},
        66: {"description": "Light Freezing Rain", "condition": "rain", "icon": "cloud-snow"},
        67: {"description": "Heavy Freezing Rain", "condition": "rain", "icon": "cloud-snow"},
        71: {"description": "Slight Snow", "condition": "snow", "icon": "snowflake"},
        73: {"description": "Moderate Snow", "condition": "snow", "icon": "snowflake"},
        75: {"description": "Heavy Snow", "condition": "snow", "icon": "snowflake"},
        77: {"description": "Snow Grains", "condition": "snow", "icon": "snowflake"},
        80: {"description": "Slight Rain Showers", "condition": "showers", "icon": "cloud-rain"},
        81: {"description": "Moderate Rain Showers", "condition": "showers", "icon": "cloud-rain"},
        82: {"description": "Violent Rain Showers", "condition": "showers", "icon": "cloud-rain"},
        85: {"description": "Slight Snow Showers", "condition": "snow", "icon": "snowflake"},
        86: {"description": "Heavy Snow Showers", "condition": "snow", "icon": "snowflake"},
        95: {"description": "Thunderstorm", "condition": "thunderstorm", "icon": "cloud-lightning"},
        96: {"description": "Thunderstorm with Slight Hail", "condition": "thunderstorm", "icon": "cloud-lightning"},
        99: {"description": "Thunderstorm with Heavy Hail", "condition": "thunderstorm", "icon": "cloud-lightning"},
    }
    return wmo_map.get(code, {"description": "Cloudy", "condition": "cloudy", "icon": "cloud"})


def get_us_aqi_category(aqi: int | None) -> dict[str, Any]:
    """
    Evaluates US EPA AQI index into formal category, color representation,
    health summary, and rule-based pollution alert.
    Note: Open-Meteo reports US AQI, which is distinct from Indian CPCB AQI.
    """
    if aqi is None:
        return {
            "category": "Data Unavailable",
            "level": 0,
            "color": "#94A3B8",
            "text_color": "text-slate-700",
            "bg_color": "bg-slate-100",
            "border_color": "border-slate-300",
            "alert": "Air quality index is currently unavailable.",
            "health_message": "Environmental station observations are missing.",
            "action_advice": "Please check back shortly or select an adjacent monitoring area.",
        }

    if aqi <= 50:
        return {
            "category": "Good",
            "level": 1,
            "color": "#059669",
            "text_color": "text-emerald-700",
            "bg_color": "bg-emerald-50",
            "border_color": "border-emerald-300",
            "alert": "Air quality is good.",
            "health_message": "Air quality is considered satisfactory, and air pollution poses little or no risk.",
            "action_advice": "An ideal day for outdoor physical activities and natural room ventilation.",
        }
    elif aqi <= 100:
        return {
            "category": "Moderate",
            "level": 2,
            "color": "#D97706",
            "text_color": "text-amber-700",
            "bg_color": "bg-amber-50",
            "border_color": "border-amber-300",
            "alert": "Sensitive individuals should monitor conditions.",
            "health_message": "Air quality is acceptable; however, unusually sensitive individuals may experience minor irritation.",
            "action_advice": "Sensitive groups should consider reducing unusually prolonged or heavy outdoor exertion.",
        }
    elif aqi <= 150:
        return {
            "category": "Unhealthy for Sensitive Groups",
            "level": 3,
            "color": "#EA580C",
            "text_color": "text-orange-700",
            "bg_color": "bg-orange-50",
            "border_color": "border-orange-300",
            "alert": "Reduce prolonged outdoor exertion.",
            "health_message": "Members of sensitive groups (children, elderly, people with asthma) may experience health effects.",
            "action_advice": "Vulnerable groups should postpone intense outdoor workouts and utilize air purification indoors.",
        }
    elif aqi <= 200:
        return {
            "category": "Unhealthy",
            "level": 4,
            "color": "#DC2626",
            "text_color": "text-red-700",
            "bg_color": "bg-red-50",
            "border_color": "border-red-300",
            "alert": "Reduce outdoor exposure.",
            "health_message": "Everyone may begin to experience health effects; members of sensitive groups may experience more serious effects.",
            "action_advice": "Keep windows closed during early hours. Wear an N95 respirator if traveling in open transport.",
        }
    elif aqi <= 300:
        return {
            "category": "Very Unhealthy",
            "level": 5,
            "color": "#7C3AED",
            "text_color": "text-purple-700",
            "bg_color": "bg-purple-50",
            "border_color": "border-purple-300",
            "alert": "Avoid unnecessary outdoor exertion.",
            "health_message": "Health alert: The risk of health effects is significantly increased for the entire population.",
            "action_advice": "Avoid outdoor physical activities. Maintain continuous HEPA indoor filtration.",
        }
    else:
        return {
            "category": "Hazardous",
            "level": 6,
            "color": "#581C87",
            "text_color": "text-purple-950",
            "bg_color": "bg-purple-100",
            "border_color": "border-purple-400",
            "alert": "Follow local public health guidance and minimize exposure.",
            "health_message": "Health warning of emergency conditions. The entire population is likely to be severely affected.",
            "action_advice": "Stay indoors, seal exterior ventilation gaps, and avoid all non-essential outdoor travel.",
        }


def generate_air_quality_insight(
    aqi: int | None,
    pm25: float | None,
    pm10: float | None,
    category: str,
    wind_speed: float | None = None,
) -> str:
    """
    Produces rule-based, objective insight describing the ambient conditions
    without medical diagnosis or fabrication.
    """
    if aqi is None:
        return "Air quality data is currently being fetched from atmospheric monitoring models. Check back in a few moments."

    parts = [f"Current ambient air quality is rated as '{category}' with a calculated US AQI of {aqi}."]

    if pm25 is not None:
        if pm25 > 35.0:
            parts.append(
                f"Fine particulate matter (PM2.5) stands at {pm25:.1f} µg/m³, which exceeds the WHO 24-hour guideline."
            )
        else:
            parts.append(
                f"Fine particulate matter (PM2.5) is at {pm25:.1f} µg/m³, indicating favorable ambient conditions."
            )

    if wind_speed is not None:
        if wind_speed < 8.0:
            parts.append(
                "Surface winds are light, reducing pollutant dispersion and trapping particulates near the ground."
            )
        elif wind_speed > 20.0:
            parts.append("Moderate to brisk winds are actively dispersing atmospheric pollutants.")

    if aqi > 100:
        parts.append(
            "Sensitive groups (children, seniors, individuals with respiratory conditions) should minimize prolonged outdoor exertion."
        )
    else:
        parts.append("Outdoor activities are generally safe for the vast majority of the community.")

    return " ".join(parts)
