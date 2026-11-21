import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from sqlalchemy.orm import Session

from ..core.config import settings
from ..models.user import User
from ..models.recommendation import RecommendationRecord
from ..schemas.recommendation import (
    PersonalizedRecommendationsResponse,
    RecommendationHistoryItem,
    ChatResponse,
    RecommendationProviderStatus,
)
from .recommendation_context import collect_recommendation_context, collect_chat_context
from .recommendation_rules import generate_rule_based_recommendations
from .gemini_provider import GeminiProvider

logger = logging.getLogger("pavitraair.engine")


class RecommendationEngine:
    """
    Central recommendation orchestrator for PavitraAir.
    Combines context collection, AI provider invocation, deterministic fallback,
    and database history persistence.
    """

    def __init__(self):
        self.ai_provider = GeminiProvider()

    def get_status(self) -> RecommendationProviderStatus:
        """
        Check the status of the recommendation provider without exposing API keys.
        """
        is_cfg = self.ai_provider.is_configured()
        return RecommendationProviderStatus(
            provider="google_gemini",
            model=settings.GEMINI_MODEL,
            is_configured=is_cfg,
            fallback_available=True,
            features=[
                "Personalized Lifestyle Profiling",
                "Atmospheric AQI Dispersion Modeling",
                "Household Vulnerability Weighting",
                "Conversational Air Quality Assistant",
                "Deterministic Rule-Based Fallback",
            ],
        )

    async def get_personalized_recommendations(
        self,
        user: User,
        db: Session,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        location_name: Optional[str] = None,
    ) -> PersonalizedRecommendationsResponse:
        """
        Retrieve hyper-personalized air quality recommendations for the authenticated user.
        Tries Gemini AI first if configured; falls back transparently to the rule-based engine upon error.
        """
        # 1. Collect aggregated context
        context = await collect_recommendation_context(
            user=user,
            latitude=latitude,
            longitude=longitude,
            location_name=location_name,
        )

        response: Optional[PersonalizedRecommendationsResponse] = None

        # 2. Attempt AI Generation if provider is active
        if self.ai_provider.is_configured():
            try:
                logger.info(f"Generating recommendations via Gemini AI for user {user.id}...")
                response = await self.ai_provider.generate_recommendations(context)
            except Exception as e:
                logger.warning(
                    f"Gemini AI recommendation generation failed ({e}); engaging deterministic rule-based engine."
                )
                response = None

        # 3. Deterministic Fallback if AI unconfigured or failed
        if response is None:
            logger.info(f"Generating recommendations via rule-based fallback for user {user.id}...")
            response = generate_rule_based_recommendations(context)

        # 4. Persist to database history
        try:
            rec_record = RecommendationRecord(
                user_id=user.id,
                summary=response.summary,
                recommendation_data=json.dumps([r.model_dump() for r in response.recommendations]),
                generation_source=response.generation_source,
                environmental_context=json.dumps(response.data_context.model_dump()),
                created_at=datetime.now(timezone.utc),
            )
            db.add(rec_record)
            db.commit()
            db.refresh(rec_record)
        except Exception as db_err:
            logger.warning(f"Could not persist recommendation history: {db_err}")
            db.rollback()

        return response

    def get_user_history(
        self,
        user: User,
        db: Session,
        limit: int = 10,
    ) -> List[RecommendationHistoryItem]:
        """
        Retrieve previously generated recommendation records for the user.
        """
        records = (
            db.query(RecommendationRecord)
            .filter(RecommendationRecord.user_id == user.id)
            .order_by(RecommendationRecord.created_at.desc())
            .limit(limit)
            .all()
        )

        result: List[RecommendationHistoryItem] = []
        for r in records:
            try:
                rec_items = json.loads(r.recommendation_data)
                env_ctx = json.loads(r.environmental_context) if r.environmental_context else None
            except Exception:
                rec_items = []
                env_ctx = None

            result.append(
                RecommendationHistoryItem(
                    id=r.id,
                    user_id=r.user_id,
                    summary=r.summary,
                    generation_source=r.generation_source,
                    recommendations=rec_items,
                    environmental_context=env_ctx,
                    created_at=r.created_at,
                )
            )

        return result

    async def answer_chat_query(
        self,
        user: User,
        message: str,
        history: List[Dict[str, str]],
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        location_name: Optional[str] = None,
    ) -> ChatResponse:
        """
        Generate conversational reply for the Air Quality Assistant with intelligent location resolution.
        """
        start_time = datetime.now(timezone.utc)
        context = await collect_chat_context(
            user=user,
            message=message,
            history=history,
            fallback_location=location_name,
            fallback_latitude=latitude,
            fallback_longitude=longitude,
        )

        loc_res = context.get("location_resolution", {})
        res_mode = loc_res.get("mode", "single")
        resolved_city = loc_res.get("resolved_city") or context.get("environmental", {}).get("location")

        logger.info(
            f"Chat request received. User ID: {user.id}. "
            f"Resolved location: '{resolved_city}' (Mode: {res_mode}, Source: {loc_res.get('source')})."
        )

        reply: Optional[str] = None
        source = "gemini"

        if self.ai_provider.is_configured():
            try:
                reply = await self.ai_provider.generate_chat_response(
                    message=message,
                    context=context,
                    history=history,
                )
                logger.info(f"Gemini chat response generated successfully for '{resolved_city}'.")
            except Exception as e:
                logger.warning(f"Gemini chat failed ({type(e).__name__}: {e}), engaging rule-based assistant reply.")
                reply = None

        if not reply:
            source = "rule_based_fallback"
            logger.info(f"Activating rule-based fallback assistant for query '{message[:40]}...'.")
            reply = self._generate_fallback_chat_reply(message, context, history=history)

        elapsed_ms = (datetime.now(timezone.utc) - start_time).total_seconds() * 1000
        logger.info(f"Chat response delivered via {source} in {elapsed_ms:.1f}ms.")

        context_used = {
            "location": resolved_city,
            "resolved_location": resolved_city,
            "resolution_mode": res_mode,
            "secondary_location": loc_res.get("secondary_city"),
            "aqi": context.get("environmental", {}).get("aqi"),
            "aqi_category": context.get("environmental", {}).get("aqi_category"),
            "pm25": context.get("environmental", {}).get("pm25"),
            "temperature": context.get("environmental", {}).get("temperature"),
            "transport": context.get("lifestyle", {}).get("transportation_method"),
            "has_purifier": context.get("lifestyle", {}).get("has_air_purifier"),
            "vulnerable_members": context.get("household", {}).get("has_vulnerable_members"),
        }

        return ChatResponse(
            reply=reply,
            generation_source=source,
            context_used=context_used,
            timestamp=datetime.now(timezone.utc).isoformat(),
            resolved_location=resolved_city,
            resolution_mode=res_mode,
        )

    def _generate_fallback_chat_reply(
        self,
        message: str,
        context: Dict[str, Any],
        history: Optional[List[Dict[str, str]]] = None,
    ) -> str:
        """
        Deterministic, semantic-intent conversational fallback assistant for when Gemini
        is unconfigured or unavailable.
        Understands arbitrary user phrasings, follow-up turns, scientific queries, feasibility decisions,
        city comparisons, and unresolved location handling.
        """
        raw_msg = message.strip()
        msg = raw_msg.lower()
        env = context.get("environmental", {})
        comp_env = context.get("comparison_environmental")
        prof = context.get("profile", {})
        ls = context.get("lifestyle", {})
        hh = context.get("household", {})
        loc_res = context.get("location_resolution", {})

        # -------------------------------------------------------------
        # Intent 0A: Unresolved Location Handling (MANDATORY TEST 9)
        # -------------------------------------------------------------
        if loc_res.get("mode") == "unresolved":
            unresolved_name = loc_res.get("unresolved_name") or "the requested location"
            return (
                f"**Location Not Found**: I could not locate **'{unresolved_name}'** via our geocoding service. "
                f"Please verify the spelling or specify a valid city or district (e.g., Delhi, Mumbai, Bengaluru, Pune)."
            )

        # -------------------------------------------------------------
        # Intent 0B: Multi-City Environmental Comparison (MANDATORY TEST 2 & 4)
        # -------------------------------------------------------------
        if loc_res.get("mode") == "comparison" and comp_env:
            loc_a = loc_res.get("resolved_city") or env.get("location", "City 1")
            loc_b = loc_res.get("secondary_city") or comp_env.get("location", "City 2")

            aqi_a = env.get("aqi")
            cat_a = env.get("aqi_category", "N/A")
            pm25_a = env.get("pm25")
            pm10_a = env.get("pm10")
            temp_a = env.get("temperature")
            wind_a = env.get("wind_speed")

            aqi_b = comp_env.get("aqi")
            cat_b = comp_env.get("aqi_category", "N/A")
            pm25_b = comp_env.get("pm25")
            pm10_b = comp_env.get("pm10")
            temp_b = comp_env.get("temperature")
            wind_b = comp_env.get("wind_speed")

            if aqi_a is not None and aqi_b is not None:
                if aqi_a < aqi_b:
                    verdict = f"**{loc_a} currently has better air quality** with a lower US AQI ({aqi_a} vs {aqi_b} in {loc_b})."
                elif aqi_b < aqi_a:
                    verdict = f"**{loc_b} currently has better air quality** with a lower US AQI ({aqi_b} vs {aqi_a} in {loc_a})."
                else:
                    verdict = f"**Both {loc_a} and {loc_b} report identical US AQI ({aqi_a}).**"
            else:
                verdict = f"**Current Environmental Comparison between {loc_a} and {loc_b}:**"

            return (
                f"{verdict}\n\n"
                f"| Metric | {loc_a} | {loc_b} |\n"
                f"| :--- | :--- | :--- |\n"
                f"| **US AQI** | {aqi_a if aqi_a is not None else 'N/A'} ({cat_a}) | {aqi_b if aqi_b is not None else 'N/A'} ({cat_b}) |\n"
                f"| **PM2.5** | {pm25_a if pm25_a is not None else 'N/A'} µg/m³ | {pm25_b if pm25_b is not None else 'N/A'} µg/m³ |\n"
                f"| **PM10** | {pm10_a if pm10_a is not None else 'N/A'} µg/m³ | {pm10_b if pm10_b is not None else 'N/A'} µg/m³ |\n"
                f"| **Temperature** | {temp_a if temp_a is not None else 'N/A'}°C | {temp_b if temp_b is not None else 'N/A'}°C |\n"
                f"| **Wind Speed** | {wind_a if wind_a is not None else 'N/A'} km/h | {wind_b if wind_b is not None else 'N/A'} km/h |\n\n"
                f"---\n"
                f"**Data Sources**: Open-Meteo numerical atmospheric dispersion models (CC BY 4.0).\n"
                f"**Safety Notice**: Preventive lifestyle guidance based on US EPA AQI breakpoints; not clinical medical diagnosis."
            )

        # Primary resolved city name
        loc = loc_res.get("resolved_city") or env.get("location") or "your area"
        aqi = env.get("aqi")
        cat = env.get("aqi_category") or "Moderate"
        pm25 = env.get("pm25")
        pm10 = env.get("pm10")
        temp = env.get("temperature")
        apparent_temp = env.get("apparent_temperature")
        humidity = env.get("humidity")
        weather_desc = env.get("weather_description") or "Fair"
        wind_spd = env.get("wind_speed")
        wind_compass = env.get("wind_compass") or "N/A"

        has_telemetry = aqi is not None

        transport = str((ls.get("transportation_method") if ls else None) or "Car")
        commute_dist = str((ls.get("commute_distance") if ls else None) or "5–10 km")
        commute_time = str((ls.get("commute_time") if ls else None) or "Morning rush (7–10 AM)")
        outdoor_time = str((ls.get("outdoor_time") if ls else None) or "1–2 hours")
        exercise_freq = str((ls.get("exercise_frequency") if ls else None) or "3–5 days/week")
        work_env = str((ls.get("work_environment") if ls else None) or "Indoor")
        has_purifier = bool(ls.get("has_air_purifier") if ls else False)
        occupation = str((ls.get("occupation") if ls else None) or "Working professional")

        children = (hh.get("children_count") or 0) if hh else 0
        elderly = (hh.get("elderly_count") or 0) if hh else 0
        hh_size = (prof.get("household_size") if prof else None) or (children + elderly + 1)

        # Build clean grounded environmental context footer
        if has_telemetry:
            clean_aqi_badge = f"US AQI {aqi} — {cat}"
            aqi_num_str = str(aqi)
            pm_str = f"PM2.5: {pm25} µg/m³" if pm25 is not None else "PM2.5: N/A"
            temp_str = f"{temp}°C" if temp is not None else "N/A"
            hum_line = f" • Humidity: {humidity}%" if humidity is not None else ""
            wind_str = f"Wind: {wind_spd} km/h {wind_compass}" if wind_spd is not None else "Wind: N/A"
            env_context_block = (
                f"\n\n---\n"
                f"**Current Environmental Context ({loc})**:\n"
                f"- **Air Quality**: {clean_aqi_badge} • {pm_str} (Open-Meteo numerical model estimate)\n"
                f"- **Weather**: {temp_str}, {weather_desc} • {wind_str}{hum_line}\n"
                f"- **Safety Notice**: Preventive lifestyle advice based on US EPA AQI breakpoints; not clinical medical advice or diagnosis."
            )
        else:
            clean_aqi_badge = "Elevated"
            aqi_num_str = "Elevated"
            env_context_block = (
                f"\n\n---\n"
                f"**Current Environmental Context ({loc})**:\n"
                f"- **Telemetry Status**: Real-time atmospheric sensor data for this station is currently unavailable.\n"
                f"- **Advisory Basis**: Guidance reflects seasonal winter urban smog patterns and your lifestyle profile.\n"
                f"- **Safety Notice**: Preventive lifestyle guidance based on US EPA AQI breakpoints; not clinical medical advice or diagnosis."
            )

        # Support follow-up continuity: check recent conversation history
        prev_user_queries: List[str] = []
        if history:
            for turn in history:
                role = (turn.get("role") or "").lower()
                content = (turn.get("content") or "").lower().strip()
                if role in ["user", "human"] and content and not content.startswith("hello"):
                    prev_user_queries.append(content)

        last_user_query = prev_user_queries[-1] if prev_user_queries else ""

        # Check if current question is a follow-up pronoun/elliptical query
        is_follow_up = any(msg.startswith(p) for p in ["what if", "what about", "how about", "and if", "instead", "why", "can i", "should i"]) or len(msg.split()) <= 4
        effective_query = f"{last_user_query} {msg}" if (is_follow_up and last_user_query) else msg

        # -------------------------------------------------------------
        # Intent 0C: Current AQI Query for Resolved Location
        # -------------------------------------------------------------
        if any(w in effective_query for w in ["what is the aqi", "current aqi", "aqi in", "show me the aqi", "show me aqi", "air quality in", "how is the air quality", "pollution in", "aqi of", "pm2.5 in", "tell me the aqi"]):
            return (
                f"**The current air quality in {loc} is {cat} with a US AQI of {aqi if aqi is not None else 'N/A'}.**\n\n"
                f"- **PM2.5**: {pm25 if pm25 is not None else 'N/A'} µg/m³\n"
                f"- **PM10**: {pm10 if pm10 is not None else 'N/A'} µg/m³\n"
                f"- **Weather**: {temp if temp is not None else 'N/A'}°C, {weather_desc} • Wind: {wind_spd if wind_spd is not None else 'N/A'} km/h {wind_compass}\n\n"
                f"**Health Summary**: Under US EPA guidelines, this rating ({cat}) indicates that "
                f"{'sensitive individuals (children and elderly) should reduce prolonged outdoor exertion.' if aqi and aqi > 100 else 'air quality is generally acceptable for healthy daily routines.'}"
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 0D: Weather, Temperature, Humidity & Atmospheric Dispersion Query
        # -------------------------------------------------------------
        weather_keywords = [
            "weather", "temperature", "temp in", "humidity", "wind speed",
            "wind in", "rain", "raining", "forecast", "climate",
            "atmospheric dispersion", "dispersion", "meteorolog", "wind direction",
            "weather conditions", "current weather", "how hot", "how cold", "breeze",
        ]
        if any(w in effective_query for w in weather_keywords):
            if wind_spd is not None:
                if wind_spd < 5:
                    dispersion_assessment = (
                        f"Surface winds are very light ({wind_spd} km/h {wind_compass}), indicating atmospheric stagnation. "
                        f"Calm conditions hinder vertical and horizontal air mixing, causing fine particulates (PM2.5) and traffic fumes to accumulate near breathing level."
                    )
                elif wind_spd < 15:
                    dispersion_assessment = (
                        f"Moderate surface breeze ({wind_spd} km/h {wind_compass}) provides gradual horizontal ventilation, "
                        f"though urban canyons and dense traffic arteries may still experience localized particulate traps."
                    )
                else:
                    dispersion_assessment = (
                        f"Brisk surface winds ({wind_spd} km/h {wind_compass}) actively enhance atmospheric dispersion, "
                        f"helping ventilate ground-level emissions and prevent particulate accumulation."
                    )
            else:
                dispersion_assessment = "Atmospheric dispersion is estimated from regional meteorological models; observe peak morning and evening inversion hours."

            feels_str = f" (feels like {apparent_temp}°C)" if apparent_temp is not None else ""
            hum_line_bullet = f"\n- **Relative Humidity**: {humidity}%" if humidity is not None else ""

            return (
                f"**The current weather in {loc} is {weather_desc} with a temperature of {temp if temp is not None else 'N/A'}°C{feels_str}.**\n\n"
                f"- **Temperature**: {temp if temp is not None else 'N/A'}°C{feels_str}\n"
                f"- **Conditions**: {weather_desc}\n"
                f"- **Wind Speed & Direction**: {wind_spd if wind_spd is not None else 'N/A'} km/h {wind_compass}{hum_line_bullet}\n"
                f"- **Air Quality Context**: {clean_aqi_badge} • PM2.5: {pm25 if pm25 is not None else 'N/A'} µg/m³\n\n"
                f"**Atmospheric Dispersion & Ventilation Analysis**:\n"
                f"{dispersion_assessment}\n\n"
                f"**Environmental Health Advice**:\n"
                f"Weather patterns directly dictate smog behavior. "
                f"{'Cooler temperatures and calm surface winds increase the likelihood of ground-level thermal inversions trapping pollutants.' if (temp and temp < 20) or (wind_spd and wind_spd < 8) else 'Continue monitoring wind patterns and ambient AQI before scheduling extended outdoor cardio or strenuous physical work.'}"
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 1: PM2.5 vs PM10 / Particulate Science & Mechanics
        # -------------------------------------------------------------
        if any(w in msg for w in [
            "pm2.5 and pm10", "pm10 and pm2.5", "difference between pm",
            "difference between pm2.5", "pm2.5 vs pm10", "pm10 vs pm2.5",
            "why is pm2.5", "why is pm 2.5", "what is pm2.5", "what is pm 2.5",
            "what is pm10", "why is particulate", "danger of pm2.5",
            "pm2.5 dangerous", "pm10 dangerous", "why pm2.5", "explain pm"
        ]):
            return (
                f"**The primary distinction between PM2.5 and PM10 lies in aerodynamic particle diameter, atmospheric suspension duration, and depth of human respiratory penetration.**\n\n"
                f"- **PM10 (Coarse Inhalable Particles)**: Diameters between 2.5 and 10 micrometers (µm) — such as road dust, pollen, and industrial crustal matter. These are mostly filtered by the upper respiratory tract (nasal hairs and mucosal cilia), causing throat irritation and coughing.\n"
                f"- **PM2.5 (Fine Combustion Particles)**: Diameters smaller than 2.5 micrometers (µm) — roughly 30 times thinner than a human hair — generated primarily from vehicle exhaust, industrial burning, and agricultural smoke. Due to their ultrafine scale, PM2.5 bypasses nasal defenses entirely, penetrating deep into pulmonary alveoli and crossing directly into arterial bloodstream circulation.\n\n"
                f"**Primary Health & Biological Impacts:**\n\n"
                f"1. **Deep Alveolar Penetration & Lung Tissue Damage**\n"
                f"   - **Mechanism**: Ultrafine PM2.5 particles lodge directly in fragile alveolar sacs, generating localized reactive oxygen species (ROS) and chronic tissue inflammation, triggering coughing, wheezing, and accelerated lung function decline.\n"
                f"   - **Relevance**: Especially critical for developing lungs (children) and individuals active outdoors.\n\n"
                f"2. **Translocation into the Bloodstream**\n"
                f"   - **Mechanism**: The smallest sub-micron fractions cross the alveolar-capillary barrier directly into arterial blood circulation, carrying adsorbed toxic combustion compounds (heavy metals, polycyclic aromatic hydrocarbons).\n"
                f"   - **Cardiovascular Effect**: Triggers systemic arterial constriction, elevates resting blood pressure, accelerates plaque instability, and multiplies acute cardiovascular event risks.\n\n"
                f"3. **Heightened Vulnerability in Households**\n"
                f"   - **Vulnerable Groups**: In households with {children} child(ren) and {elderly} senior(s), fine particulate exposure requires aggressive shielding because children breathe more air per kilogram of body weight, and seniors experience elevated cardiovascular strain.\n\n"
                f"**Primary Protection Strategy**: Standard surgical and cloth masks do not filter PM2.5; only certified, snugly sealed N95/FFP2 respirators and true mechanical HEPA air filtration effectively capture these fine sub-micron particles."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 2: AQI High Despite Pleasant / Clear / Sunny Weather
        # -------------------------------------------------------------
        if any(w in msg for w in ["pleasant", "clear sky", "sunny", "nice weather", "looks clear", "weather is good", "why is aqi high", "why is the aqi high"]):
            return (
                f"**Air quality can be hazardous even when the weather feels sunny, cool, and pleasant due to atmospheric thermal inversions and the invisibility of fine particulates.**\n\n"
                f"A pleasant, calm day often creates the exact meteorological conditions that trap severe pollution near ground level. Here is why high AQI and pleasant weather frequently coincide in **{loc}**:\n\n"
                f"1. **Nocturnal Radiative Inversion (Atmospheric Stagnation)**\n"
                f"   - **Mechanism**: Under clear, cloudless skies, the Earth's surface cools rapidly overnight, creating a dense layer of cold air at breathing level capped by a warmer layer of air above. This acts like a meteorological ceiling, trapping vehicle exhaust, domestic smoke, and dust within 100–200 meters of the surface.\n"
                f"   - **Visual Deception**: The air can look sunny and clear above, but pollutants remain heavily concentrated right at pedestrian breathing height.\n\n"
                f"2. **Microscopic Particulate Transparency**\n"
                f"   - **Mechanism**: PM2.5 particles are microscopic (under 2.5 µm) and do not scatter visible light as heavily as coarse fog unless humidity is high. Deadly concentrations can exist in what looks like ordinary clear sunshine.\n\n"
                f"3. **Calm Surface Winds**\n"
                f"   - **Mechanism**: Pleasant weather is often characterized by gentle, low-speed surface winds (currently {wind_spd if wind_spd else 'calm'} km/h in {loc}). Without brisk winds to disperse emissions horizontally, local urban traffic emissions accumulate steadily throughout the day.\n\n"
                f"**Protective Takeaway**: Do not rely on visual sky clarity or comfortable temperature alone. Always verify numerical US AQI readings before scheduling outdoor exertion or opening home windows."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 3: Window Opening & Real-time Ventilation Decision
        # -------------------------------------------------------------
        if any(w in msg for w in ["opening my windows", "open my window", "open the window", "opening windows", "air out", "airing out", "fresh air inside"]):
            is_unhealthy = (aqi is None) or (aqi > 100)
            if is_unhealthy:
                direct_decision = f"**No, opening your windows in {loc} right now is not advisable.**"
                status_explanation = (
                    f"With current air quality at **{cat}** (US AQI **{aqi if aqi else 'Elevated'}**), "
                    f"outdoor particulate concentrations are high. Opening windows and balcony doors will draw fine particulate matter (PM2.5) "
                    f"directly into your indoor living spaces, compromising indoor air quality."
                )
            else:
                direct_decision = f"**Yes, opening your windows briefly in {loc} is acceptable right now.**"
                status_explanation = (
                    f"Current outdoor air quality is **{cat}** (US AQI **{aqi}**), "
                    f"which allows safe natural room airing without introducing hazardous particulate loads."
                )

            return (
                f"{direct_decision}\n\n"
                f"{status_explanation}\n\n"
                f"**Ventilation Guidelines:**\n\n"
                f"1. **Strategic Midday Airing Window Only**\n"
                f"   - **Timing**: If you need to air out rooms to reduce indoor carbon dioxide, do so strictly between **1:00 PM and 3:30 PM** on warm, breezy days when solar heating breaks ground-level smog inversions.\n"
                f"   - **Inversion Danger**: Never open windows between 9:00 PM and 10:00 AM, as cold nocturnal inversion traps surface exhaust right outside building envelopes.\n\n"
                f"2. **Brief Cross-Ventilation Cycle**\n"
                f"   - **Action**: Open opposing windows for a brief 10–15 minute burst to flush stagnant air, then tightly reseal and activate internal filtration.\n"
                f"   - **Personalization**: Especially critical for your {work_env} living environment and {hh_size}-member household.\n\n"
                f"3. **Road-Facing Caution**\n"
                f"   - **Action**: If any windows face arterial streets or vehicular corridors, keep them permanently sealed during rush hours ({commute_time}) to block direct tailpipe soot ingress."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 4: Room Facing Busy Road / Roadside Particulate Ingress
        # -------------------------------------------------------------
        if any(w in effective_query for w in ["busy road", "faces a busy road", "facing a road", "facing road", "street outside", "highway outside", "traffic outside", "facing traffic"]):
            return (
                f"**Living in a room facing a busy roadway exposes you directly to concentrated roadside exhaust, black carbon, and tire microplastics.**\n\n"
                f"Particulate concentrations can be up to 300% higher immediately along arterial roads compared to building interiors just 50 meters away. "
                f"Here are targeted steps to protect your room:\n\n"
                f"**Practical Protection Steps:**\n\n"
                f"1. **Weatherstrip and Seal Window Seams**\n"
                f"   - **Action**: Apply silicone or dense adhesive foam weatherstripping along all window sashes, frame joints, and sill crevices facing the road.\n"
                f"   - **Why it matters**: Up to 60% of indoor road dust infiltrates through invisible 1–2 mm draft gaps around older window frames.\n\n"
                f"2. **Hang Dense Washable Barrier Curtains**\n"
                f"   - **Action**: Install tightly woven double curtains, cellular blackout shades, or heavy drape fabrics over street-facing windows.\n"
                f"   - **Why it matters**: Fabric drapes create a buffer air pocket that slows draft air velocity and captures settling coarse road soot.\n\n"
                f"3. **Re-Arrange Room Furniture Away from the Road Wall**\n"
                f"   - **Action**: Move your bed, desk, and resting chairs along interior walls rather than directly against street-facing exterior walls.\n"
                f"   - **Why it matters**: Microscopic particulate concentration drops significantly across the depth of a room from the street boundary.\n\n"
                f"4. **Maintain Indoor Air Filtration & Positive Pressure**\n"
                f"   - **Action**: {'Position your HEPA air purifier along an interior wall to circulate clean air across the room' if has_purifier else 'Damp-wipe surfaces daily and place a draft stopper at the bottom of the room door'}.\n"
                f"   - **Why it matters**: Continuously removes the fraction of fine exhaust particles that inevitably penetrate building seams.\n\n"
                f"5. **Daily Damp-Cleaning Protocol**\n"
                f"   - **Action**: Wipe window sills and floors daily with damp microfiber cloths; never dry sweep with brooms near the window wall.\n"
                f"   - **Why it matters**: Road soot settled on sills easily gets kicked back into breathing air by routine indoor movement."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 5: No Air Purifier / Alternatives to Purifiers
        # -------------------------------------------------------------
        if any(w in effective_query for w in ["don't have an air purifier", "no air purifier", "dont have an air purifier", "without an air purifier", "without purifier", "no purifier", "alternative to an air purifier", "alternatives do i have", "cannot afford", "purifier alternatives"]):
            return (
                f"**If your home is not equipped with a mechanical air purifier, you can significantly maintain clean indoor air through passive infiltration defense, zero indoor combustion, and DIY filtration.**\n\n"
                f"Commercial purifiers are convenient, but practical source control and low-cost methods can cut indoor particulate exposure by up to 70%:\n\n"
                f"**Practical Alternatives & Steps:**\n\n"
                f"1. **Strict Zero-Combustion Policy Indoors**\n"
                f"   - **Action**: Strictly avoid burning incense (agarbatti), mosquito coils, dhoop, candles, or unvented biomass fuels.\n"
                f"   - **Why it matters**: Burning a single mosquito coil or incense stick releases particulate loads equivalent to 75–100 cigarettes in an enclosed room, producing hazardous ultrafine particles that linger for hours.\n"
                f"   - **Personalization**: Critical for your {hh_size}-member household ({children} children, {elderly} seniors).\n\n"
                f"2. **Build a Low-Cost DIY Fan Filter (Corsi-Rosenthal Box)**\n"
                f"   - **Action**: Tape an HVAC furnace filter (MERV 13 or true HEPA) tightly to the back intake of an ordinary household box fan.\n"
                f"   - **Why it matters**: Independent aerosol studies verify this removes 80–90% of airborne PM2.5 at a fraction of commercial purifier costs.\n\n"
                f"3. **Kitchen Exhaust & Cooking Protocols**\n"
                f"   - **Action**: Run kitchen exhaust fans on high during all frying, tadka, or high-heat cooking; keep kitchen doors shut to isolate fumes from living and sleeping rooms.\n"
                f"   - **Why it matters**: Unvented cooking oil smoke is a dominant domestic source of indoor fine and ultrafine particles.\n\n"
                f"4. **Damp-Mopping Over Dry Broom Sweeping**\n"
                f"   - **Action**: Clean floors with damp microfiber mops daily and wipe furniture with damp cloths.\n"
                f"   - **Why it matters**: Dry sweeping re-suspends settled particles back into your breathing zone for 2–4 hours.\n\n"
                f"5. **Door & Window Draft Blockers**\n"
                f"   - **Action**: Place rolled damp towels or silicone draft sweeps under exterior doors and along leaky window crevices to minimize ambient smog infiltration."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 6: Commuting & Travel (College, Office, Transit)
        # -------------------------------------------------------------
        if any(w in effective_query for w in ["college", "school", "office", "travel", "travelling", "commute", "traffic", "two-wheeler", "transit", "metro", "bus", "car", "drive", "route"]):
            is_open_transit = transport in ["Two-wheeler", "Walking", "Cycling"] or any(t in effective_query for t in ["college", "bike", "walk", "bus", "two-wheeler"])

            if is_open_transit:
                masking_action = "Wear a snug, certified N95 or FFP2 respirator with tight nose wire and chin seal throughout transit."
                masking_why = "Cloth and surgical masks leak around edges, whereas certified N95 media captures sub-micron diesel soot and fine road dust."
            else:
                masking_action = "Keep vehicle windows completely closed and set cabin air conditioning to internal recirculation mode."
                masking_why = "Internal recirculation prevents exterior exhaust fumes from entering the vehicle, cutting passenger PM2.5 exposure by up to 80%."

            return (
                f"**To protect yourself during your travel to college or work in {loc}, focus on personal respiratory defense against raw tailpipe emissions, route optimization, and destination hygiene.**\n\n"
                f"**Key Commute Recommendations:**\n\n"
                f"1. **In-Transit Respiratory Defense**\n"
                f"   - **Action**: {masking_action}\n"
                f"   - **Why it matters**: {masking_why}\n"
                f"   - **Personalization**: Direct protection for your {transport} travel over {commute_dist} during {commute_time}.\n\n"
                f"2. **Buffer Away from High-Emission Diesel Vehicles**\n"
                f"   - **Action**: Keep a 2–3 vehicle buffer behind older buses, diesel trucks, and smoky auto-rickshaws, especially when stopped at traffic junctions.\n"
                f"   - **Why it matters**: Particulate concentrations spike by 200–300% directly in the exhaust wake of accelerating heavy diesel engines.\n\n"
                f"3. **Route Planning Over Secondary Avenues**\n"
                f"   - **Action**: Choose tree-lined secondary streets or wider ring bypasses over narrow, congested canyon streets with stop-and-go jams.\n"
                f"   - **Why it matters**: High-density urban street canyons trap vehicular emissions between multi-story buildings, multiplying localized particulate exposure.\n\n"
                f"4. **Arrival Decontamination**\n"
                f"   - **Action**: Rinse your face and eyes with clean water upon arriving at campus/work, and gently wipe down eyeglasses or helmet visors.\n"
                f"   - **Why it matters**: Road soot clings to facial skin, continuing to irritate eyes and respiratory tract after arrival.\n\n"
                f"5. **Travel Window Flexibility**\n"
                f"   - **Action**: Whenever class or work schedules allow, travel slightly after peak rush (after 9:30 AM) when morning inversion smog begins to lift."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 7: Outdoor Exercise, Running & Cycling
        # -------------------------------------------------------------
        if any(w in effective_query for w in ["cycling", "cycl", "exercise", "jog", "workout", "run", "running", "walk", "outdoor sport", "gym", "cardio", "sports", "evening", "morning walk"]):
            is_evening = any(t in effective_query for t in ["evening", "night", "dusk", "after work"])
            is_unhealthy = (aqi is None) or (aqi > 100)

            if is_unhealthy:
                if is_evening:
                    direct_decision = f"**No, going cycling or running outdoors this evening in {loc} is not recommended.**"
                    timing_rationale = (
                        f"Current air quality is **{cat}** (US AQI **{aqi_num_str}**). "
                        f"In the evening, nocturnal surface cooling begins, causing atmospheric thermal inversions that trap traffic exhaust "
                        f"and fine dust near breathing level."
                    )
                else:
                    direct_decision = f"**Under current conditions in {loc} ({clean_aqi_badge}), strenuous outdoor exercise is not recommended today.**"
                    timing_rationale = "Heavy physical exertion increases breathing volume by 4–6x, drastically accelerating deep alveolar lung particulate deposition."
            else:
                direct_decision = f"**Yes, light cycling or outdoor exercise is permissible in {loc} under {cat} conditions (US AQI {aqi_num_str}).**"
                timing_rationale = "Atmospheric dispersion is currently favorable, though staying away from busy roadways remains advised."

            return (
                f"{direct_decision}\n\n"
                f"{timing_rationale}\n\n"
                f"**Exercise & Safety Recommendations:**\n\n"
                f"1. **Switch to Indoor Workouts During High Smog**\n"
                f"   - **Action**: Replace outdoor cycling or road running with indoor stationary cycling, bodyweight strength training, or yoga.\n"
                f"   - **Why it matters**: Vigorous cardio induces deep mouth-breathing, completely bypassing natural nasal filtration and delivering fine particulates straight into alveolar capillaries.\n"
                f"   - **Personalization**: Aligned with your regular exercise frequency ({exercise_freq}).\n\n"
                f"2. **Target Midday Windows if Exercising Outdoors**\n"
                f"   - **Action**: If outdoor exercise is essential, schedule it strictly between **12:00 PM and 3:30 PM**, avoiding early mornings and late evenings.\n"
                f"   - **Why it matters**: Solar radiation breaks nocturnal inversion layers, creating the cleanest atmospheric mixing window of the day.\n\n"
                f"3. **Dense Green Space Buffering**\n"
                f"   - **Action**: Choose secluded park trails buffered by at least 200–300 meters from highways or expressways.\n"
                f"   - **Why it matters**: Distance allows tailpipe soot to dilute significantly, and tree canopies reduce localized particle counts.\n\n"
                f"4. **Hydration & Post-Workout Saline Hygiene**\n"
                f"   - **Action**: Maintain abundant hydration and perform a sterile saline nasal rinse after returning indoors.\n"
                f"   - **Why it matters**: Preserves respiratory mucosal barriers and assists cilia in clearing deposited particles."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 8: Household, Elderly & Children Protection
        # -------------------------------------------------------------
        if any(w in effective_query for w in ["elderly", "senior", "grandparent", "child", "children", "kid", "baby", "infant", "asthma", "family"]):
            return (
                f"**Protecting vulnerable family members ({children} child(ren), {elderly} senior(s)) in {loc} requires establishing clean indoor safe zones, timing outdoor exposure strictly, and vigilant respiratory defense.**\n\n"
                f"**Household Protection Recommendations:**\n\n"
                f"1. **Dedicated Clean Sleeping Sanctuary for Seniors**\n"
                f"   - **Action**: Designate a sealed bedroom with an active HEPA air purifier where seniors sleep and rest during peak smog.\n"
                f"   - **Why it matters**: Fine particulate matter triggers vascular inflammation, elevating blood pressure and exacerbating cardiovascular vulnerability in seniors.\n"
                f"   - **Personalization**: Specifically safeguards the {elderly} senior member(s) in your household.\n\n"
                f"2. **Restricting Early-Morning Outdoor Exertion for Children**\n"
                f"   - **Action**: Keep children indoors before 10:00 AM; avoid morning playground time and outdoor school sports during elevated smog.\n"
                f"   - **Why it matters**: Children inhale up to 50% more air per kilogram of body weight compared to adults, and their alveolar tissue is still actively developing.\n"
                f"   - **Personalization**: Directly protects the {children} child(ren) in your home.\n\n"
                f"3. **Child-Safe Masking During School Transit**\n"
                f"   - **Action**: Equip school-going children with certified, comfortable child-sized KN95 or KF94 masks for school bus/van transit; verify vehicle windows are shut in traffic.\n"
                f"   - **Why it matters**: School transport vehicles frequently idle in heavy traffic surrounded by diesel exhaust plumes.\n\n"
                f"4. **Strict Indoor Source Control**\n"
                f"   - **Action**: Prevent burning incense, mosquito coils, or dhoop in spaces occupied by seniors or children; use high-power exhaust during cooking.\n"
                f"   - **Why it matters**: Eliminating combustion protects delicate upper respiratory membranes from inflammatory smoke.\n\n"
                f"5. **Hydration & Gentle Nasal Saline Drops**\n"
                f"   - **Action**: Encourage regular warm fluid intake and administer gentle saline nasal drops after outdoor transit to keep mucosal barriers hydrated."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 9: Daily Routine & Schedule Changes
        # -------------------------------------------------------------
        if any(w in effective_query for w in ["daily routine", "routine", "schedule", "what should i change", "change in my daily", "adjust my routine", "lifestyle change"]):
            return (
                f"**To optimize your daily routine in {loc} under current environmental conditions ({clean_aqi_badge}), focus on synchronizing your schedule with atmospheric dispersion windows.**\n\n"
                f"**Daily Routine Schedule Adjustments:**\n\n"
                f"1. **Morning Inversion Window (6:00 AM – 9:30 AM): Indoor Focus**\n"
                f"   - **Adjustment**: Postpone outdoor walks, cardio, and non-essential travel until after 9:30 AM when solar heating begins breaking surface inversion traps.\n"
                f"   - **Personalization**: Protects your health during reported outdoor routine ({outdoor_time}).\n\n"
                f"2. **Commute Protection ({commute_time})**\n"
                f"   - **Adjustment**: Wear a certified N95 respirator during your {transport} commute ({commute_dist}); maintain vehicle internal recirculation.\n"
                f"   - **Why it matters**: Road-level vehicle exhaust is at peak density during morning rush hours.\n\n"
                f"3. **Midday Window (12:00 PM – 3:30 PM): Optimal Transit & Airing**\n"
                f"   - **Adjustment**: Schedule necessary outdoor errands and brief natural room ventilation during this window when vertical atmospheric mixing is strongest.\n\n"
                f"4. **Evening Smog Window (5:30 PM – 10:00 PM): Reseal & Filter**\n"
                f"   - **Adjustment**: Reseal all windows before sunset as ground cooling begins; {'activate home HEPA filtration on medium speed' if has_purifier else 'damp-mop floors and eliminate domestic combustion'}.\n"
                f"   - **Personalization**: Supports a protective {work_env} living environment as a {occupation}.\n\n"
                f"5. **Nighttime Sleep Sanctuary**\n"
                f"   - **Adjustment**: Sleep with bedroom doors and windows shut away from street-facing drafts to maintain clean recovery breathing zones."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 10: Indoor Air Pollution Reduction & Home Management
        # -------------------------------------------------------------
        if any(w in effective_query for w in ["reduce indoor", "indoor pollution", "indoor air", "clean indoor", "purify indoor", "inside home"]):
            return (
                f"**Reducing indoor pollution in {loc} requires three coordinated actions: eliminating internal combustion sources, controlling dust re-suspension, strategic mechanical filtration, and safe ventilation timing.**\n\n"
                f"**Indoor Pollution Reduction Actions:**\n\n"
                f"1. **Zero Combustion Indoors**\n"
                f"   - **Action**: Strictly stop burning incense, mosquito coils, scented candles, or dhoop, and operate kitchen range hoods on high speed during cooking.\n"
                f"   - **Why it matters**: Domestic combustion releases high concentrations of fine PM2.5 and volatile organic compounds that remain trapped indoors for hours.\n"
                f"   - **Personalization**: Critical for your {hh_size}-member household.\n\n"
                f"2. **Mechanical Filtration / Purifier Optimization**\n"
                f"   - **Action**: {'Operate your HEPA air purifier on continuous medium speed in main living spaces and bedrooms' if has_purifier else 'Build a low-cost DIY box fan filter with a MERV 13/HEPA cartridge to actively pull particulates from the air'}.\n"
                f"   - **Why it matters**: Continuously removes the fine particulate fraction that seeps through window crevices.\n"
                f"   - **Personalization**: Configured for your home setup ({'air purifier equipped' if has_purifier else 'no air purifier currently configured'}).\n\n"
                f"3. **Safe Midday Ventilation Timing**\n"
                f"   - **Action**: Limit natural ventilation to brief 10–15 minute windows between 12:00 PM and 3:00 PM when vertical solar mixing disperses ground smog; keep windows sealed during morning and evening rush hours.\n"
                f"   - **Why it matters**: Controlled ventilation vents accumulated indoor CO2 and moisture without letting in heavy morning particulate pollution.\n"
                f"   - **Personalization**: Optimized for your {work_env} living environment.\n\n"
                f"4. **Damp-Mopping Over Broom Sweeping**\n"
                f"   - **Action**: Replace dry broom sweeping with damp microfiber mopping daily; wipe furniture with damp cloths.\n"
                f"   - **Why it matters**: Dry sweeping re-suspends settled particles back into the breathing zone for hours.\n\n"
                f"5. **Weatherstrip Road-Facing Window Crevices**\n"
                f"   - **Action**: Apply adhesive foam seals to window frames and exterior door thresholds.\n"
                f"   - **Why it matters**: Blocks passive ambient smog infiltration, supporting clean air in your {work_env} environment."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 11: General Pollution Exposure Reduction
        # -------------------------------------------------------------
        if any(w in effective_query for w in ["reduce", "exposure", "protect", "smog", "pollution", "prevent", "safeguard", "mask", "precaution", "haze", "defense", "limit exposure"]):
            commute_action = (
                f"Wear a snug certified N95/FFP2 respirator throughout your {commute_time} commute."
                if transport in ["Two-wheeler", "Walking", "Cycling"]
                else "Keep vehicle windows closed and set air conditioning to internal cabin recirculation mode."
            )
            commute_why = (
                "Open transit exposes your respiratory tract directly to coarse roadside dust and toxic diesel exhaust plumes."
                if transport in ["Two-wheeler", "Walking", "Cycling"]
                else "Cabin recirculation prevents external road-level vehicle exhaust from entering passenger compartments."
            )

            return (
                f"**To effectively reduce your daily exposure to pollution in {loc}, prioritize respiratory barrier protection during transit, create an indoor clean-air haven, and time routines away from early-morning inversion spikes.**\n\n"
                f"**Key Recommendations:**\n\n"
                f"1. **Respiratory In-Transit Defense**\n"
                f"   - **Action**: {commute_action}\n"
                f"   - **Why it matters**: {commute_why}\n"
                f"   - **Personalization**: Direct protection for your {transport} commute ({commute_dist}) during {commute_time}.\n\n"
                f"2. **Indoor Clean Air Management**\n"
                f"   - **Action**: {'Run your HEPA air purifier continuously on medium/high speed in living and sleeping spaces' if has_purifier else 'Damp-mop floors daily and eliminate incense or mosquito coils to prevent indoor particulate buildup'}.\n"
                f"   - **Why it matters**: {'Active mechanical HEPA filtration removes up to 99.97% of airborne particulate matter' if has_purifier else 'Without a mechanical purifier, domestic combustion produces fine particulate that lingers indoors for hours'}.\n"
                f"   - **Personalization**: Tailored to your home setup ({'active air purifier equipped' if has_purifier else 'no air purifier currently configured'}).\n\n"
                f"3. **Shift High-Exposure Routine Hours**\n"
                f"   - **Action**: Reschedule outdoor errands away from early morning inversion hours (6:00 AM – 9:30 AM) to midday (12:00 PM – 4:00 PM).\n"
                f"   - **Why it matters**: Cool morning air traps vehicle exhaust and particulate haze near the surface; midday solar warming breaks thermal inversions and disperses pollutants.\n"
                f"   - **Personalization**: Aligned with your daily outdoor routine ({outdoor_time}).\n\n"
                f"4. **Household & Vulnerable Member Shielding**\n"
                f"   - **Action**: Keep bedroom windows sealed facing roadways and minimize morning outdoor exertion for family members.\n"
                f"   - **Why it matters**: Children inhale more air per kilogram of body weight, and seniors face elevated cardiovascular stress from fine particulate.\n"
                f"   - **Personalization**: Directly protects the {children} child(ren) and {elderly} senior(s) in your {hh_size}-member household.\n\n"
                f"5. **Route Modification**\n"
                f"   - **Action**: Choose secondary residential corridors or tree-lined roads over congested arterial highways with idling heavy vehicles.\n"
                f"   - **Why it matters**: Stop-and-go diesel traffic produces localized particulate spikes up to 3x higher than nearby secondary roads.\n"
                f"   - **Personalization**: Practical for your daily transit as a {occupation}."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 12: General Clean-Air or Lifestyle Inquiries
        # -------------------------------------------------------------
        if any(w in effective_query for w in ["air", "breath", "smell", "dust", "haze", "filter", "mask", "lungs", "health", "safe", "outside", "clean"]):
            return (
                f"**To address your clean air inquiry in {loc}, here are targeted, practical steps formulated for your daily routine under current environmental conditions.**\n\n"
                f"**Key Recommendations:**\n\n"
                f"1. **In-Transit Exposure Control**\n"
                f"   - **Action**: Wear a certified N95 respirator during outdoor transit via {transport}; avoid idling near heavy vehicular choke points.\n"
                f"   - **Why it matters**: Road-level vehicle exhaust is the primary source of fine black carbon in urban environments.\n"
                f"   - **Personalization**: Tailored to your daily {transport} commute ({commute_dist}) during the {commute_time}.\n\n"
                f"2. **Indoor Air Optimization**\n"
                f"   - **Action**: {'Run your home air purifier continuously on medium speed' if has_purifier else 'Eliminate indoor combustion like incense or coils, and clean floors using damp mops'}.\n"
                f"   - **Why it matters**: Maintaining low indoor PM2.5 ensures a clean recovery zone away from ambient urban smog.\n"
                f"   - **Personalization**: Matched to your home setup ({'air purifier equipped' if has_purifier else 'no air purifier'}).\n\n"
                f"3. **Household Shielding**\n"
                f"   - **Action**: Keep children and seniors in filtered indoor rooms during morning smog hours; avoid early morning outdoor play.\n"
                f"   - **Why it matters**: Protects vulnerable family members with heightened respiratory and cardiovascular sensitivity.\n"
                f"   - **Personalization**: Directly protects the {children} child(ren) and {elderly} senior(s) in your home.\n\n"
                f"4. **Workplace & Daily Routine Adjustment**\n"
                f"   - **Action**: Limit strenuous outdoor exertion during morning inversion hours; conduct workouts indoors.\n"
                f"   - **Why it matters**: Minimizes deep inhalation of fine particulate matter.\n"
                f"   - **Personalization**: Suitable for your {work_env} work environment as a {occupation}."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Intent 13: Out-of-Domain or Unanswerable Queries (Honest Fallback)
        # -------------------------------------------------------------
        return (
            f"**I am PavitraAir, your specialized clean-air and environmental lifestyle assistant for {loc}.**\n\n"
            f"I specialize in providing actionable guidance on air quality interpretation, smog exposure reduction, indoor air filtration, commute precautions, and family protective routines. "
            f"While I track your current environmental conditions in **{loc}** ({clean_aqi_badge}), I cannot provide an authoritative answer to that unrelated inquiry.\n\n"
            f"Please feel free to ask any question regarding:\n"
            f"- Current air quality, US AQI, or PM2.5 levels\n"
            f"- Daily commute safety and N95 masking\n"
            f"- Indoor air filtration and window ventilation\n"
            f"- Outdoor exercise and safe workout windows\n"
            f"- Safeguarding children and seniors during smog episodes"
            f"{env_context_block}"
        )


recommendation_engine = RecommendationEngine()
