import logging
import re
from typing import Dict, Any, Optional, List, Tuple
from dataclasses import dataclass, field

from .geocoding_service import GeocodingService, DEFAULT_INDIAN_CITIES

logger = logging.getLogger("pavitraair.location_resolver")

# Common Indian and global city aliases / normalized forms
CITY_ALIASES: Dict[str, str] = {
    "delhi": "New Delhi",
    "new delhi": "New Delhi",
    "dilli": "New Delhi",
    "ncr": "New Delhi",
    "mumbai": "Mumbai",
    "bombay": "Mumbai",
    "bangalore": "Bengaluru",
    "bengaluru": "Bengaluru",
    "kolkata": "Kolkata",
    "calcutta": "Kolkata",
    "chennai": "Chennai",
    "madras": "Chennai",
    "ahmedabad": "Ahmedabad",
    "amdavad": "Ahmedabad",
    "pune": "Pune",
    "poona": "Pune",
    "hyderabad": "Hyderabad",
    "jaipur": "Jaipur",
    "lucknow": "Lucknow",
    "chandigarh": "Chandigarh",
    "bhopal": "Bhopal",
    "surat": "Surat",
    "patna": "Patna",
    "kanpur": "Kanpur",
    "nagpur": "Nagpur",
    "indore": "Indore",
    "varanasi": "Varanasi",
    "banaras": "Varanasi",
    "kashi": "Varanasi",
    "vadodara": "Vadodara",
    "baroda": "Vadodara",
    "gurgaon": "Gurugram",
    "gurugram": "Gurugram",
    "noida": "Noida",
    "ghaziabad": "Ghaziabad",
    "faridabad": "Faridabad",
    "coimbatore": "Coimbatore",
    "kochi": "Kochi",
    "cochin": "Kochi",
    "thiruvananthapuram": "Thiruvananthapuram",
    "trivandrum": "Thiruvananthapuram",
    "visakhapatnam": "Visakhapatnam",
    "vizag": "Visakhapatnam",
    "agra": "Agra",
    "amritsar": "Amritsar",
    "ludhiana": "Ludhiana",
    "mysore": "Mysuru",
    "mysuru": "Mysuru",
    "nashik": "Nashik",
    "rajkot": "Rajkot",
    "shimla": "Shimla",
    "srinagar": "Srinagar",
    "dehradun": "Dehradun",
    "guwahati": "Guwahati",
    "ranchi": "Ranchi",
    "raipur": "Raipur",
    "bhubaneswar": "Bhubaneswar",
    "jodhpur": "Jodhpur",
    "udaipur": "Udaipur",
    "gwalior": "Gwalior",
    "aurangabad": "Chhatrapati Sambhajinagar",
    "mangalore": "Mangaluru",
    "mangaluru": "Mangaluru",
}

# Stop words to strip from candidate location tokens
STOP_WORDS = {
    "today", "tomorrow", "tonight", "yesterday", "right", "now", "currently",
    "this", "morning", "evening", "afternoon", "night", "week", "please",
    "tell", "me", "what", "is", "the", "aqi", "air", "quality", "weather",
    "temperature", "how", "city", "area", "place", "state", "near", "about",
    "compare", "difference", "between", "better", "worse", "versus", "vs",
    "and", "with", "or", "to", "in", "at", "for", "of", "from", "an", "a",
}

# Common English non-location phrases to prevent false location matching
NON_LOCATION_PHRASES = {
    "my family", "my children", "elderly family", "family", "children", "elderly", "seniors",
    "an outdoor jog", "outdoor jog", "a jog", "jog", "walk", "an outdoor walk", "exercise",
    "outdoor exercise", "cycling", "running", "jogging", "daily commute", "commute", "travel",
    "travelling", "college", "school", "work", "office", "daily routine", "routine",
    "my room", "room", "windows", "my windows", "air purifier", "purifier",
    "air pollution", "pollution", "exposure", "smog", "dust", "pm25", "pm10", "mask", "n95",
    "open windows", "opening windows", "bed room", "bedroom", "living room",
}


@dataclass
class ResolvedLocation:
    name: str
    display_name: str
    latitude: float
    longitude: float
    state: Optional[str] = None
    country: Optional[str] = "India"
    country_code: Optional[str] = "IN"
    source: str = "explicit"  # "explicit", "history", "profile", "default"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "display_name": self.display_name,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "state": self.state,
            "country": self.country,
            "country_code": self.country_code,
            "source": self.source,
        }


@dataclass
class LocationResolutionResult:
    mode: str  # "single", "comparison", "unresolved", "profile"
    primary: Optional[ResolvedLocation] = None
    secondary: Optional[ResolvedLocation] = None
    unresolved_name: Optional[str] = None
    error_message: Optional[str] = None

    @property
    def is_comparison(self) -> bool:
        return self.mode == "comparison" and self.primary is not None and self.secondary is not None

    @property
    def is_unresolved(self) -> bool:
        return self.mode == "unresolved"


class LocationResolver:
    """
    Dedicated location resolution service.
    Enforces strict resolution priority:
    1. Explicit location(s) in latest user message.
    2. Previously established location in current conversation history.
    3. User's saved profile location.
    4. Unresolved location error (never silently substitutes a different city).
    """

    @classmethod
    async def resolve(
        cls,
        message: str,
        history: Optional[List[Dict[str, str]]] = None,
        profile_location: Optional[Dict[str, Any]] = None,
    ) -> LocationResolutionResult:
        raw_msg = (message or "").strip()
        msg_lower = raw_msg.lower()

        # -------------------------------------------------------------
        # STEP 1: Check for Multi-City Comparison Intent
        # -------------------------------------------------------------
        comparison_pair = cls._extract_comparison_candidates(msg_lower)
        if comparison_pair:
            cand_a, cand_b = comparison_pair
            loc_a = await cls._geocode_candidate(cand_a)
            loc_b = await cls._geocode_candidate(cand_b)

            if loc_a and loc_b:
                loc_a.source = "explicit_comparison"
                loc_b.source = "explicit_comparison"
                return LocationResolutionResult(
                    mode="comparison",
                    primary=loc_a,
                    secondary=loc_b,
                )
            elif not loc_a:
                return LocationResolutionResult(
                    mode="unresolved",
                    unresolved_name=cand_a,
                    error_message=f"I could not locate '{cand_a}' for comparison. Please verify the city spelling.",
                )
            elif not loc_b:
                return LocationResolutionResult(
                    mode="unresolved",
                    unresolved_name=cand_b,
                    error_message=f"I could not locate '{cand_b}' for comparison. Please verify the city spelling.",
                )

        # -------------------------------------------------------------
        # STEP 2: Check for Explicit "Home / Profile" reference
        # -------------------------------------------------------------
        if cls._is_home_reference(msg_lower):
            profile_loc = cls._build_from_profile(profile_location, source="profile_home")
            if profile_loc:
                return LocationResolutionResult(mode="profile", primary=profile_loc)

        # -------------------------------------------------------------
        # STEP 3: Check for Explicit Single Location in Latest Message
        # -------------------------------------------------------------
        candidate, candidate_type = cls._extract_single_candidate(raw_msg)
        if candidate:
            loc = await cls._geocode_candidate(candidate)
            if loc:
                loc.source = "explicit"
                return LocationResolutionResult(mode="single", primary=loc)
            else:
                # User explicitly requested a location that cannot be geocoded!
                # NEVER silently substitute Ahmedabad or profile city!
                return LocationResolutionResult(
                    mode="unresolved",
                    unresolved_name=candidate,
                    error_message=(
                        f"I could not find location information for '{candidate}'. "
                        f"Please check the spelling or specify a valid city or district."
                    ),
                )

        # -------------------------------------------------------------
        # STEP 4: Retain Previously Established City from Conversation History
        # -------------------------------------------------------------
        if history:
            historical_loc = await cls._find_established_city_in_history(history)
            if historical_loc:
                historical_loc.source = "history"
                return LocationResolutionResult(mode="single", primary=historical_loc)

        # -------------------------------------------------------------
        # STEP 5: Default to Authenticated User's Profile Location
        # -------------------------------------------------------------
        profile_loc = cls._build_from_profile(profile_location, source="profile")
        if profile_loc:
            return LocationResolutionResult(mode="profile", primary=profile_loc)

        # Default fallback if profile is empty (New Delhi reference)
        default_loc = ResolvedLocation(
            name="New Delhi",
            display_name="New Delhi, Delhi, India",
            latitude=28.6139,
            longitude=77.2090,
            state="Delhi",
            country="India",
            country_code="IN",
            source="default",
        )
        return LocationResolutionResult(mode="single", primary=default_loc)

    @classmethod
    def _is_home_reference(cls, text: str) -> bool:
        home_triggers = [
            "my home", "near my home", "around my home", "at home",
            "my city", "in my city", "where i live", "my area",
            "in my area", "near me", "my location", "here", "local area",
        ]
        return any(re.search(rf"\b{re.escape(trigger)}\b", text) for trigger in home_triggers)

    @classmethod
    def _extract_comparison_candidates(cls, text: str) -> Optional[Tuple[str, str]]:
        # Pattern 1: Compare X and/with/vs Y
        patterns = [
            r"compare\s+(?:the\s+)?(?:air\s+quality\s+in\s+|aqi\s+in\s+|weather\s+in\s+)?([\w\s]+?)\s+(?:and|with|vs\.?|versus|to)\s+([\w\s]+)",
            r"which\s+city\s+has\s+better\s+(?:air\s+quality|aqi|air)[,:\s]+([\w\s]+?)\s+or\s+([\w\s]+)",
            r"which\s+(?:one\s+)?is\s+better[,:\s]+([\w\s]+?)\s+or\s+([\w\s]+)",
            r"difference\s+between\s+(?:the\s+)?(?:air\s+quality\s+in\s+)?([\w\s]+?)\s+and\s+([\w\s]+)",
            r"how\s+does\s+([\w\s]+?)\s+compare\s+to\s+([\w\s]+)",
        ]

        for pat in patterns:
            match = re.search(pat, text, re.IGNORECASE)
            if match:
                cand_a = cls._clean_candidate_string(match.group(1))
                cand_b = cls._clean_candidate_string(match.group(2))
                if cand_a and cand_b and cand_a != cand_b:
                    return cand_a, cand_b

        return None

    @classmethod
    def _extract_single_candidate(cls, text: str) -> Tuple[Optional[str], Optional[str]]:
        """
        Extracts candidate location name from user message.
        Returns (candidate_name, detection_method)
        """
        # First check explicit prepositional markers: in, at, near, around
        preposition_patterns = [
            r"\b(?:in|at|near|around)\s+([\w\s\-]+?)(?:[?,.]|$|\s+(?:right now|today|tomorrow|currently|this morning|this evening|yesterday))",
            r"(?:air quality|aqi|weather|pollution|forecast|smog|temperature)\s+(?:in|at|of|for)\s+([\w\s\-]+?)(?:[?,.]|$)",
            r"(?:show me|tell me|how is|what is)\s+(?:the\s+)?(?:air quality|aqi|weather|pollution)\s+(?:in|at|for|of)\s+([\w\s\-]+?)(?:[?,.]|$)",
        ]

        for pat in preposition_patterns:
            match = re.search(pat, text, re.IGNORECASE)
            if match:
                raw_cand = match.group(1).strip()
                cand_lower = raw_cand.lower()

                # Ignore known non-location phrases
                if any(nlp in cand_lower for nlp in NON_LOCATION_PHRASES):
                    continue

                candidate = cls._clean_candidate_string(raw_cand)
                c_lower = candidate.lower()

                if not candidate or c_lower in STOP_WORDS or c_lower in NON_LOCATION_PHRASES:
                    continue

                # Words count check: city names are rarely more than 3 words
                if len(candidate.split()) > 3:
                    continue

                return candidate, "preposition"

        # Second check for direct alias matches in sentence
        text_lower = text.lower()
        # Sort aliases by length descending so "new delhi" matches before "delhi"
        sorted_aliases = sorted(CITY_ALIASES.keys(), key=lambda k: len(k), reverse=True)
        for alias in sorted_aliases:
            if re.search(rf"\b{re.escape(alias)}\b", text_lower):
                return CITY_ALIASES[alias], "alias"

        return None, None

    @classmethod
    def _clean_candidate_string(cls, cand: str) -> str:
        if not cand:
            return ""
        cleaned = re.sub(r"[^\w\s\-]", "", cand).strip()
        words = [w for w in cleaned.split() if w.lower() not in STOP_WORDS]
        return " ".join(words).strip()

    @classmethod
    async def _geocode_candidate(cls, candidate: str) -> Optional[ResolvedLocation]:
        if not candidate or len(candidate) < 2:
            return None

        clean_cand = candidate.strip()
        clean_lower = clean_cand.lower()

        # Check aliases
        normalized_name = CITY_ALIASES.get(clean_lower, clean_cand)

        # Check curated Indian cities first for fast zero-latency lookup
        for default_city in DEFAULT_INDIAN_CITIES:
            if clean_lower == default_city["name"].lower() or normalized_name.lower() == default_city["name"].lower():
                return ResolvedLocation(
                    name=default_city["name"],
                    display_name=default_city["display_name"],
                    latitude=default_city["latitude"],
                    longitude=default_city["longitude"],
                    state=default_city.get("state"),
                    country="India",
                    country_code="IN",
                )

        # Call Open-Meteo Geocoding API via GeocodingService
        try:
            results = await GeocodingService.search(normalized_name, count=5)
            if results:
                best = results[0]
                return ResolvedLocation(
                    name=best.get("name", normalized_name),
                    display_name=best.get("display_name", f"{normalized_name}, India"),
                    latitude=best["latitude"],
                    longitude=best["longitude"],
                    state=best.get("state"),
                    country=best.get("country", "India"),
                    country_code=best.get("country_code", "IN"),
                )
        except Exception as e:
            logger.warning(f"Geocoding service failed for candidate '{candidate}': {e}")

        return None

    @classmethod
    async def _find_established_city_in_history(
        cls, history: List[Dict[str, str]]
    ) -> Optional[ResolvedLocation]:
        """
        Scans conversation history backwards to find the most recently established city.
        """
        if not history:
            return None

        # Scan backwards from most recent message
        for turn in reversed(history[-8:]):
            content = (turn.get("content") or "").strip()
            if not content:
                continue

            # Check if this turn mentioned any known city or alias
            cand, _ = cls._extract_single_candidate(content)
            if cand:
                loc = await cls._geocode_candidate(cand)
                if loc:
                    return loc

        return None

    @classmethod
    def _build_from_profile(
        cls, profile_location: Optional[Dict[str, Any]], source: str = "profile"
    ) -> Optional[ResolvedLocation]:
        if not profile_location:
            return None

        city = profile_location.get("city") or profile_location.get("name")
        lat = profile_location.get("latitude")
        lon = profile_location.get("longitude")

        if lat is not None and lon is not None and city:
            return ResolvedLocation(
                name=city,
                display_name=f"{city}, {profile_location.get('state', 'India')}",
                latitude=float(lat),
                longitude=float(lon),
                state=profile_location.get("state"),
                country="India",
                country_code="IN",
                source=source,
            )

        # If only city is known, try finding in DEFAULT_INDIAN_CITIES
        if city:
            c_lower = city.lower()
            for d in DEFAULT_INDIAN_CITIES:
                if c_lower == d["name"].lower():
                    return ResolvedLocation(
                        name=d["name"],
                        display_name=d["display_name"],
                        latitude=d["latitude"],
                        longitude=d["longitude"],
                        state=d.get("state"),
                        country="India",
                        country_code="IN",
                        source=source,
                    )

        return None
