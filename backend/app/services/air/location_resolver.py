import logging
import re
from dataclasses import dataclass
from typing import Any

from .geocoding_service import DEFAULT_INDIAN_CITIES, GeocodingService
from .location_resolver_data import CITY_ALIASES, NON_LOCATION_PHRASES, STOP_WORDS

logger = logging.getLogger("pavitraair.location_resolver")


@dataclass
class ResolvedLocation:
    name: str
    display_name: str
    latitude: float
    longitude: float
    state: str | None = None
    country: str | None = "India"
    country_code: str | None = "IN"
    source: str = "explicit"  # "explicit", "history", "profile", "default"

    def to_dict(self) -> dict[str, Any]:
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
    primary: ResolvedLocation | None = None
    secondary: ResolvedLocation | None = None
    unresolved_name: str | None = None
    error_message: str | None = None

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
        history: list[dict[str, str]] | None = None,
        profile_location: dict[str, Any] | None = None,
        saved_profile_location: dict[str, Any] | None = None,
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
        explicit_home_triggers = (
            "my home",
            "near my home",
            "around my home",
            "at home",
            "my saved city",
            "where i live",
        )
        if cls._is_home_reference(msg_lower):
            if saved_profile_location and any(
                re.search(rf"\b{re.escape(t)}\b", msg_lower) for t in explicit_home_triggers
            ):
                home_loc = cls._build_from_profile(saved_profile_location, source="profile_home")
                if home_loc:
                    return LocationResolutionResult(mode="profile", primary=home_loc)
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
            "my home",
            "near my home",
            "around my home",
            "at home",
            "my city",
            "in my city",
            "where i live",
            "my area",
            "in my area",
            "near me",
            "my location",
            "here",
            "local area",
        ]
        return any(re.search(rf"\b{re.escape(trigger)}\b", text) for trigger in home_triggers)

    @classmethod
    def _is_non_location_candidate(cls, cand: str) -> bool:
        if not cand:
            return True
        c_lower = cand.lower().strip()
        if c_lower in STOP_WORDS or c_lower in NON_LOCATION_PHRASES:
            return True
        if any(nlp == c_lower or f" {nlp} " in f" {c_lower} " for nlp in NON_LOCATION_PHRASES):
            return True
        # Reject scientific pollutant tokens (e.g. pm2, pm25, pm10, co2, no2, so2, o3)
        if re.fullmatch(r"(?:pm\s*\d+(?:\.\d+)?|co2?|no2|so2|o3|aqi)", c_lower):
            return True
        if c_lower.startswith(("my ", "your ", "our ", "their ", "this ", "that ")):
            stripped = c_lower.split(maxsplit=1)[1] if " " in c_lower else ""
            if stripped in NON_LOCATION_PHRASES or stripped in STOP_WORDS:
                return True
        return False

    @classmethod
    def _extract_comparison_candidates(cls, text: str) -> tuple[str, str] | None:
        # Pattern 1: Compare X and/with/vs Y
        patterns = [
            r"compare\s+(?:the\s+)?(?:air\s+quality\s+in\s+|aqi\s+in\s+|weather\s+in\s+)?([\w\s]+?)\s+(?:and|with|vs\.?|versus|to)\s+([\w\s]+)",
            r"which\s+city\s+has\s+better\s+(?:air\s+quality|aqi|air)[,:\s]+([\w\s]+?)\s+or\s+([\w\s]+)",
            r"which\s+(?:one\s+)?is\s+better[,:\s]+([\w\s]+?)\s+or\s+([\w\s]+)",
            r"difference\s+between\s+(?:the\s+)?(?:air\s+quality\s+in\s+)?([\w\s.]+?)\s+and\s+([\w\s.]+)",
            r"how\s+does\s+([\w\s]+?)\s+compare\s+to\s+([\w\s]+)",
        ]

        for pat in patterns:
            match = re.search(pat, text, re.IGNORECASE)
            if match:
                cand_a = cls._clean_candidate_string(match.group(1))
                cand_b = cls._clean_candidate_string(match.group(2))
                if (
                    cand_a
                    and cand_b
                    and cand_a != cand_b
                    and not cls._is_non_location_candidate(cand_a)
                    and not cls._is_non_location_candidate(cand_b)
                ):
                    return cand_a, cand_b

        return None

    @classmethod
    def _extract_single_candidate(cls, text: str) -> tuple[str | None, str | None]:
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
                if cls._is_non_location_candidate(candidate):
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
    async def _geocode_candidate(cls, candidate: str) -> ResolvedLocation | None:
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
    async def _find_established_city_in_history(cls, history: list[dict[str, str]]) -> ResolvedLocation | None:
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
        cls, profile_location: dict[str, Any] | None, source: str = "profile"
    ) -> ResolvedLocation | None:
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
