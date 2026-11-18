import logging
import time
from typing import List, Dict, Any, Optional
import httpx

logger = logging.getLogger("pavitraair.geocoding")

# In-memory TTL cache for geocoding queries
_GEOCODING_CACHE: Dict[str, Dict[str, Any]] = {}
CACHE_TTL_SECONDS = 900  # 15 minutes

# Curated reference Indian cities with precise coordinates
DEFAULT_INDIAN_CITIES: List[Dict[str, Any]] = [
    {
        "name": "New Delhi",
        "state": "Delhi",
        "country": "India",
        "country_code": "IN",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "display_name": "New Delhi, Delhi, India",
    },
    {
        "name": "Mumbai",
        "state": "Maharashtra",
        "country": "India",
        "country_code": "IN",
        "latitude": 19.0760,
        "longitude": 72.8777,
        "display_name": "Mumbai, Maharashtra, India",
    },
    {
        "name": "Bengaluru",
        "state": "Karnataka",
        "country": "India",
        "country_code": "IN",
        "latitude": 12.9716,
        "longitude": 77.5946,
        "display_name": "Bengaluru, Karnataka, India",
    },
    {
        "name": "Kolkata",
        "state": "West Bengal",
        "country": "India",
        "country_code": "IN",
        "latitude": 22.5726,
        "longitude": 88.3639,
        "display_name": "Kolkata, West Bengal, India",
    },
    {
        "name": "Hyderabad",
        "state": "Telangana",
        "country": "India",
        "country_code": "IN",
        "latitude": 17.3850,
        "longitude": 78.4867,
        "display_name": "Hyderabad, Telangana, India",
    },
    {
        "name": "Chennai",
        "state": "Tamil Nadu",
        "country": "India",
        "country_code": "IN",
        "latitude": 13.0827,
        "longitude": 80.2707,
        "display_name": "Chennai, Tamil Nadu, India",
    },
    {
        "name": "Ahmedabad",
        "state": "Gujarat",
        "country": "India",
        "country_code": "IN",
        "latitude": 23.0225,
        "longitude": 72.5714,
        "display_name": "Ahmedabad, Gujarat, India",
    },
    {
        "name": "Pune",
        "state": "Maharashtra",
        "country": "India",
        "country_code": "IN",
        "latitude": 18.5204,
        "longitude": 73.8567,
        "display_name": "Pune, Maharashtra, India",
    },
    {
        "name": "Jaipur",
        "state": "Rajasthan",
        "country": "India",
        "country_code": "IN",
        "latitude": 26.9124,
        "longitude": 75.7873,
        "display_name": "Jaipur, Rajasthan, India",
    },
    {
        "name": "Lucknow",
        "state": "Uttar Pradesh",
        "country": "India",
        "country_code": "IN",
        "latitude": 26.8467,
        "longitude": 80.9462,
        "display_name": "Lucknow, Uttar Pradesh, India",
    },
    {
        "name": "Chandigarh",
        "state": "Chandigarh",
        "country": "India",
        "country_code": "IN",
        "latitude": 30.7333,
        "longitude": 76.7794,
        "display_name": "Chandigarh, India",
    },
    {
        "name": "Bhopal",
        "state": "Madhya Pradesh",
        "country": "India",
        "country_code": "IN",
        "latitude": 23.2599,
        "longitude": 77.4126,
        "display_name": "Bhopal, Madhya Pradesh, India",
    },
]


class GeocodingService:
    BASE_URL = "https://geocoding-api.open-meteo.com/v1/search"

    @classmethod
    def get_default_locations(cls) -> List[Dict[str, Any]]:
        """Returns standard curated Indian cities for instant selection."""
        return DEFAULT_INDIAN_CITIES

    @classmethod
    async def search(cls, query: str, count: int = 10) -> List[Dict[str, Any]]:
        """
        Searches Open-Meteo Geocoding API for locations matching query.
        Prioritizes Indian results and falls back to curated cities if offline.
        """
        query_clean = query.strip()
        if not query_clean or len(query_clean) < 2:
            return cls.get_default_locations()[:count]

        cache_key = f"{query_clean.lower()}_{count}"
        now = time.time()
        if cache_key in _GEOCODING_CACHE:
            entry = _GEOCODING_CACHE[cache_key]
            if now - entry["timestamp"] < CACHE_TTL_SECONDS:
                return entry["data"]

        params = {
            "name": query_clean,
            "count": count,
            "language": "en",
            "format": "json",
        }

        try:
            async with httpx.AsyncClient(timeout=6.0) as client:
                response = await client.get(cls.BASE_URL, params=params)
                if response.status_code == 200:
                    payload = response.json()
                    results = payload.get("results", [])

                    formatted: List[Dict[str, Any]] = []
                    for item in results:
                        name = item.get("name", "")
                        state = item.get("admin1") or item.get("admin2") or ""
                        country = item.get("country", "")
                        country_code = item.get("country_code", "")
                        lat = item.get("latitude")
                        lon = item.get("longitude")

                        if lat is None or lon is None:
                            continue

                        # Build friendly label
                        parts = [name]
                        if state:
                            parts.append(state)
                        if country:
                            parts.append(country)
                        display_name = ", ".join(parts)

                        formatted.append({
                            "name": name,
                            "state": state,
                            "country": country,
                            "country_code": country_code,
                            "latitude": float(lat),
                            "longitude": float(lon),
                            "display_name": display_name,
                        })

                    # Sort to prioritize Indian locations (country_code == 'IN')
                    formatted.sort(key=lambda x: 0 if x.get("country_code") == "IN" else 1)

                    if formatted:
                        _GEOCODING_CACHE[cache_key] = {"data": formatted, "timestamp": now}
                        return formatted

        except Exception as e:
            logger.warning(f"Geocoding API request for '{query}' failed: {e}. Checking local index.")

        # Fallback to matching standard Indian cities locally
        lower_q = query_clean.lower()
        matched = [
            c for c in DEFAULT_INDIAN_CITIES
            if lower_q in c["name"].lower() or lower_q in c.get("state", "").lower()
        ]
        if matched:
            return matched

        return []
