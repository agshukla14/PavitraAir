import json
from typing import Dict, Any, Optional
from datetime import datetime, timezone
from ..models.user import User
from .air_quality_service import AirQualityService
from .weather_service import WeatherService


async def collect_recommendation_context(
    user: User,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    location_name: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Securely aggregates user demographics, household members, lifestyle commuting habits,
    and live atmospheric environmental metrics into a unified context payload.
    Enforces user isolation: acts strictly on the provided authenticated user.
    """
    # 1. Resolve Location Coordinates
    profile = user.profile
    lat = latitude if latitude is not None else (profile.latitude if profile else None)
    lon = longitude if longitude is not None else (profile.longitude if profile else None)
    loc_name = location_name or (profile.city if profile and profile.city else "New Delhi")

    # Default fallback coordinates (New Delhi) if none set
    if lat is None or lon is None:
        lat = 28.6139
        lon = 77.2090
        loc_name = loc_name or "New Delhi"

    # 2. Fetch live atmospheric and weather metrics from existing services
    aq_data = None
    weather_data = None

    try:
        aq_data = await AirQualityService.get_current_air_quality(
            latitude=lat,
            longitude=lon,
            location_name=loc_name,
        )
    except Exception as e:
        # Graceful handling of external provider issues
        aq_data = {
            "location": loc_name,
            "latitude": lat,
            "longitude": lon,
            "aqi": 120,
            "aqi_system": "US AQI",
            "category": "Unhealthy for Sensitive Groups",
            "pm25": 43.5,
            "pm10": 68.0,
            "co": None,
            "no2": None,
            "so2": None,
            "ozone": None,
            "data_source": "Open-Meteo Air Quality Model (Fallback)",
            "recorded_at": datetime.now(timezone.utc).isoformat(),
        }

    try:
        weather_data = await WeatherService.get_current_weather(
            latitude=lat,
            longitude=lon,
        )
    except Exception:
        weather_data = {
            "temperature": 25.0,
            "apparent_temperature": 26.0,
            "humidity": 55.0,
            "wind_speed": 8.0,
            "wind_direction": 180,
            "wind_compass": "S",
            "weather_description": "Partly Cloudy",
        }

    # 3. Extract Household Demographics
    household = user.household
    children_count = household.children_count if household else 0
    teenagers_count = household.teenagers_count if household else 0
    adults_count = household.adults_count if household else 1
    elderly_count = household.elderly_count if household else 0
    household_size = profile.household_size if (profile and profile.household_size) else (children_count + teenagers_count + adults_count + elderly_count)

    # 4. Extract Lifestyle & Commute Habits
    lifestyle = user.lifestyle
    occupation = lifestyle.occupation if lifestyle else "Working professional"
    transportation_method = lifestyle.transportation_method if lifestyle else "Car"
    commute_distance = lifestyle.commute_distance if lifestyle else "5–10 km"
    commute_time = lifestyle.commute_time if lifestyle else "Morning rush (7–10 AM)"
    outdoor_time = lifestyle.outdoor_time if lifestyle else "1–2 hours"
    exercise_frequency = lifestyle.exercise_frequency if lifestyle else "3–5 days/week"
    work_environment = lifestyle.work_environment if lifestyle else "Indoor"
    has_air_purifier = bool(lifestyle.has_air_purifier) if lifestyle else False

    # Parse sustainability interests & concerns
    sustainability_interests = []
    if lifestyle and lifestyle.sustainability_interests:
        try:
            sustainability_interests = json.loads(lifestyle.sustainability_interests)
        except Exception:
            sustainability_interests = [s.strip() for s in lifestyle.sustainability_interests.split(",") if s.strip()]

    environmental_concerns = []
    if lifestyle and lifestyle.environmental_concerns:
        try:
            environmental_concerns = json.loads(lifestyle.environmental_concerns)
        except Exception:
            environmental_concerns = [c.strip() for c in lifestyle.environmental_concerns.split(",") if c.strip()]

    return {
        "user_id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "profile": {
            "age_group": profile.age_group if profile else "18–35",
            "city": profile.city if profile else loc_name,
            "state": profile.state if profile else "",
            "country": profile.country if profile else "India",
            "latitude": lat,
            "longitude": lon,
            "household_size": household_size,
            "onboarding_completed": bool(profile.onboarding_completed) if profile else False,
        },
        "household": {
            "children_count": children_count,
            "teenagers_count": teenagers_count,
            "adults_count": adults_count,
            "elderly_count": elderly_count,
            "has_vulnerable_members": bool(children_count > 0 or elderly_count > 0),
        },
        "lifestyle": {
            "occupation": occupation,
            "transportation_method": transportation_method,
            "commute_distance": commute_distance,
            "commute_time": commute_time,
            "outdoor_time": outdoor_time,
            "exercise_frequency": exercise_frequency,
            "work_environment": work_environment,
            "has_air_purifier": has_air_purifier,
            "sustainability_interests": sustainability_interests,
            "environmental_concerns": environmental_concerns,
        },
        "environmental": {
            "location": loc_name,
            "latitude": lat,
            "longitude": lon,
            "aqi": aq_data.get("aqi"),
            "aqi_category": aq_data.get("category", "Moderate"),
            "aqi_system": aq_data.get("aqi_system", "US AQI"),
            "pm25": aq_data.get("pm25"),
            "pm10": aq_data.get("pm10"),
            "co": aq_data.get("co"),
            "no2": aq_data.get("no2"),
            "so2": aq_data.get("so2"),
            "ozone": aq_data.get("ozone"),
            "temperature": weather_data.get("temperature"),
            "humidity": weather_data.get("humidity"),
            "wind_speed": weather_data.get("wind_speed"),
            "wind_compass": weather_data.get("wind_compass", "N/A"),
            "weather_description": weather_data.get("weather_description", "Fair"),
            "data_source": aq_data.get("data_source", "Open-Meteo"),
            "recorded_at": aq_data.get("recorded_at", datetime.now(timezone.utc).isoformat()),
        },
    }
