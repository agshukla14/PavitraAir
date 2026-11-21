import json
import logging
from typing import Dict, Any, Optional, List
from datetime import datetime, timezone

from ..models.user import User
from .air_quality_service import AirQualityService
from .weather_service import WeatherService
from .location_resolver import LocationResolver, LocationResolutionResult, ResolvedLocation

logger = logging.getLogger("pavitraair.context")


async def _fetch_city_environmental_data(loc: ResolvedLocation) -> Dict[str, Any]:
    """
    Retrieves full environmental data (AQI, pollutants, meteorology) for a resolved location.
    """
    aq_data = None
    weather_data = None

    try:
        aq_data = await AirQualityService.get_current_air_quality(
            latitude=loc.latitude,
            longitude=loc.longitude,
            location_name=loc.name,
        )
    except Exception as e:
        logger.warning(f"Could not retrieve live AQ for {loc.name}: {e}")
        aq_data = {
            "location": loc.name,
            "latitude": loc.latitude,
            "longitude": loc.longitude,
            "aqi": None,
            "aqi_system": "US AQI",
            "category": "Data Unavailable",
            "pm25": None,
            "pm10": None,
            "co": None,
            "no2": None,
            "so2": None,
            "ozone": None,
            "data_source": "Open-Meteo Air Quality Model",
            "recorded_at": datetime.now(timezone.utc).isoformat(),
        }

    try:
        weather_data = await WeatherService.get_current_weather(
            latitude=loc.latitude,
            longitude=loc.longitude,
        )
    except Exception as e:
        logger.warning(f"Could not retrieve live weather for {loc.name}: {e}")
        weather_data = {
            "temperature": None,
            "apparent_temperature": None,
            "humidity": None,
            "wind_speed": None,
            "wind_direction": None,
            "wind_compass": "N/A",
            "weather_description": "Unknown",
        }

    return {
        "location": loc.name,
        "display_name": loc.display_name,
        "latitude": loc.latitude,
        "longitude": loc.longitude,
        "state": loc.state,
        "country": loc.country,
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
        "apparent_temperature": weather_data.get("apparent_temperature"),
        "humidity": weather_data.get("humidity"),
        "wind_speed": weather_data.get("wind_speed"),
        "wind_direction": weather_data.get("wind_direction"),
        "wind_compass": weather_data.get("wind_compass", "N/A"),
        "weather_description": weather_data.get("weather_description", "Fair"),
        "data_source": aq_data.get("data_source", "Open-Meteo Air Quality API (CC BY 4.0)"),
        "recorded_at": aq_data.get("recorded_at", datetime.now(timezone.utc).isoformat()),
        "hourly_forecast": aq_data.get("hourly_forecast", []),
    }


async def collect_chat_context(
    user: User,
    message: str,
    history: Optional[List[Dict[str, str]]] = None,
    fallback_location: Optional[str] = None,
    fallback_latitude: Optional[float] = None,
    fallback_longitude: Optional[float] = None,
) -> Dict[str, Any]:
    """
    Intelligent context aggregator for the conversational Air Quality Assistant.
    Enforces dynamic location resolution:
    - Resolves location mentioned in the user message.
    - If user asks to compare two cities, resolves and fetches data for BOTH independently.
    - Retains previously established city from conversational history for follow-ups.
    - Falls back to saved user profile city ONLY when no specific location is mentioned.
    - NEVER silently substitutes the profile city when an unknown or different city is asked.
    """
    profile = user.profile
    profile_loc_dict = {
        "city": profile.city if profile and profile.city else fallback_location,
        "state": profile.state if profile else None,
        "latitude": profile.latitude if profile and profile.latitude is not None else fallback_latitude,
        "longitude": profile.longitude if profile and profile.longitude is not None else fallback_longitude,
    }

    # 1. Resolve Location(s)
    resolution: LocationResolutionResult = await LocationResolver.resolve(
        message=message,
        history=history,
        profile_location=profile_loc_dict,
    )

    # 2. Fetch Environmental Data for Resolved Location(s)
    primary_env = None
    secondary_env = None

    if resolution.mode == "unresolved":
        # Location explicitly requested but could not be geocoded
        primary_env = {
            "location": resolution.unresolved_name or "Unknown Location",
            "latitude": None,
            "longitude": None,
            "aqi": None,
            "aqi_category": "Unresolved",
            "pm25": None,
            "pm10": None,
            "status": "unresolved",
            "error_message": resolution.error_message,
        }
    elif resolution.is_comparison:
        # Comparison query: Fetch data for both cities independently
        primary_env = await _fetch_city_environmental_data(resolution.primary)
        secondary_env = await _fetch_city_environmental_data(resolution.secondary)
    elif resolution.primary:
        # Single resolved city (explicit, history, or profile)
        primary_env = await _fetch_city_environmental_data(resolution.primary)

    # 3. Extract User Demographics & Lifestyle
    household = user.household
    children_count = household.children_count if household else 0
    teenagers_count = household.teenagers_count if household else 0
    adults_count = household.adults_count if household else 1
    elderly_count = household.elderly_count if household else 0
    household_size = profile.household_size if (profile and profile.household_size) else (children_count + teenagers_count + adults_count + elderly_count)

    lifestyle = user.lifestyle
    occupation = lifestyle.occupation if lifestyle else "Working professional"
    transportation_method = lifestyle.transportation_method if lifestyle else "Car"
    commute_distance = lifestyle.commute_distance if lifestyle else "5–10 km"
    commute_time = lifestyle.commute_time if lifestyle else "Morning rush (7–10 AM)"
    outdoor_time = lifestyle.outdoor_time if lifestyle else "1–2 hours"
    exercise_frequency = lifestyle.exercise_frequency if lifestyle else "3–5 days/week"
    work_environment = lifestyle.work_environment if lifestyle else "Indoor"
    has_air_purifier = bool(lifestyle.has_air_purifier) if lifestyle else False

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
        "location_resolution": {
            "mode": resolution.mode,
            "resolved_city": resolution.primary.name if resolution.primary else None,
            "resolved_display_name": resolution.primary.display_name if resolution.primary else None,
            "secondary_city": resolution.secondary.name if resolution.secondary else None,
            "secondary_display_name": resolution.secondary.display_name if resolution.secondary else None,
            "source": resolution.primary.source if resolution.primary else "unresolved",
            "unresolved_name": resolution.unresolved_name,
            "error_message": resolution.error_message,
        },
        "user_profile": {
            "saved_city": profile.city if profile else "Ahmedabad",
            "state": profile.state if profile else "Gujarat",
            "age_group": profile.age_group if profile else "18–35",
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
        "environmental": primary_env,
        "comparison_environmental": secondary_env,
    }


async def collect_recommendation_context(
    user: User,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    location_name: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Context aggregator for personalized recommendation cards (Dashboard).
    Uses the user's selected dashboard location or profile coordinates.
    """
    profile = user.profile
    lat = latitude if latitude is not None else (profile.latitude if profile else None)
    lon = longitude if longitude is not None else (profile.longitude if profile else None)
    loc_name = location_name or (profile.city if profile and profile.city else "Ahmedabad")

    if lat is None or lon is None:
        lat = 23.0225
        lon = 72.5714
        loc_name = loc_name or "Ahmedabad"

    loc = ResolvedLocation(
        name=loc_name,
        display_name=f"{loc_name}, India",
        latitude=lat,
        longitude=lon,
        source="dashboard",
    )

    env_data = await _fetch_city_environmental_data(loc)

    household = user.household
    children_count = household.children_count if household else 0
    teenagers_count = household.teenagers_count if household else 0
    adults_count = household.adults_count if household else 1
    elderly_count = household.elderly_count if household else 0
    household_size = profile.household_size if (profile and profile.household_size) else (children_count + teenagers_count + adults_count + elderly_count)

    lifestyle = user.lifestyle
    occupation = lifestyle.occupation if lifestyle else "Working professional"
    transportation_method = lifestyle.transportation_method if lifestyle else "Car"
    commute_distance = lifestyle.commute_distance if lifestyle else "5–10 km"
    commute_time = lifestyle.commute_time if lifestyle else "Morning rush (7–10 AM)"
    outdoor_time = lifestyle.outdoor_time if lifestyle else "1–2 hours"
    exercise_frequency = lifestyle.exercise_frequency if lifestyle else "3–5 days/week"
    work_environment = lifestyle.work_environment if lifestyle else "Indoor"
    has_air_purifier = bool(lifestyle.has_air_purifier) if lifestyle else False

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
        "environmental": env_data,
    }
