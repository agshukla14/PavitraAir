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
from .recommendation_context import collect_recommendation_context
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
        Generate conversational reply for the Air Quality Assistant.
        """
        context = await collect_recommendation_context(
            user=user,
            latitude=latitude,
            longitude=longitude,
            location_name=location_name,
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
            except Exception as e:
                logger.warning(f"Gemini chat failed ({e}), engaging rule-based assistant reply.")
                reply = None

        if not reply:
            source = "rule_based_fallback"
            reply = self._generate_fallback_chat_reply(message, context)

        context_used = {
            "location": context.get("environmental", {}).get("location"),
            "aqi": context.get("environmental", {}).get("aqi"),
            "aqi_category": context.get("environmental", {}).get("aqi_category"),
            "pm25": context.get("environmental", {}).get("pm25"),
            "transport": context.get("lifestyle", {}).get("transportation_method"),
            "has_purifier": context.get("lifestyle", {}).get("has_air_purifier"),
            "vulnerable_members": context.get("household", {}).get("has_vulnerable_members"),
        }

        return ChatResponse(
            reply=reply,
            generation_source=source,
            context_used=context_used,
            timestamp=datetime.now(timezone.utc).isoformat(),
        )

    def _generate_fallback_chat_reply(self, message: str, context: Dict[str, Any]) -> str:
        """
        Deterministic, category-specific conversational fallback assistant for when Gemini
        is unconfigured or unavailable.
        Generates direct answers, 3-5 structured recommendations with rationale and personalization,
        environmental telemetry context, and safety limitations.
        """
        msg = message.lower().strip()
        env = context.get("environmental", {})
        prof = context.get("profile", {})
        ls = context.get("lifestyle", {})
        hh = context.get("household", {})

        loc = env.get("location") or (prof.get("city") if prof else None) or "your area"
        aqi = env.get("aqi")
        cat = env.get("aqi_category") or "Moderate"
        pm25 = env.get("pm25")
        temp = env.get("temperature")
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

        # Build grounded environmental context footer
        if has_telemetry:
            aqi_str = f"US AQI {aqi} ({cat})"
            pm_str = f"PM2.5: {pm25} µg/m³" if pm25 is not None else "PM2.5: N/A"
            temp_str = f"{temp}°C" if temp is not None else "N/A"
            wind_str = f"Wind: {wind_spd} km/h {wind_compass}" if wind_spd is not None else "Wind: N/A"
            env_context_block = (
                f"\n\n---\n"
                f"**Current Environmental Context ({loc})**:\n"
                f"- **Air Quality**: {aqi_str} • {pm_str} (Open-Meteo model estimate)\n"
                f"- **Weather**: {temp_str}, {weather_desc} • {wind_str}\n"
                f"- **Safety Notice**: Preventive lifestyle guidance based on US EPA AQI breakpoints; not clinical medical advice or diagnosis."
            )
        else:
            env_context_block = (
                f"\n\n---\n"
                f"**Current Environmental Context ({loc})**:\n"
                f"- **Telemetry Status**: Real-time atmospheric sensor data for this station is currently unavailable.\n"
                f"- **Advisory Basis**: Recommendations reflect seasonal urban smog patterns and your lifestyle profile.\n"
                f"- **Safety Notice**: Preventive lifestyle guidance based on US EPA AQI breakpoints; not clinical medical advice or diagnosis."
            )

        # -------------------------------------------------------------
        # Category 1: Exposure Reduction / Smog Protection
        # -------------------------------------------------------------
        if any(w in msg for w in ["reduc", "exposur", "protect", "smog", "pollution", "prevent", "safeguard", "mask", "precaution", "haze", "defense", "limit exposure", "danger", "harm"]):
            purifier_action = (
                "Run your HEPA air purifier continuously on medium/high speed in living and sleeping spaces."
                if has_purifier
                else "Damp-mop floors daily and strictly avoid burning incense, mosquito coils, or candles to prevent indoor particulate buildup."
            )
            purifier_why = (
                "Active mechanical HEPA filtration removes up to 99.97% of airborne particulate matter."
                if has_purifier
                else "Without a mechanical purifier, domestic combustion produces fine particulate that lingers indoors for hours."
            )
            purifier_pers = (
                "Tailored to your active home air purifier setup."
                if has_purifier
                else "Tailored to your current home setup (no mechanical air purifier configured)."
            )

            commute_action = (
                f"Wear a snugly fitted certified N95/FFP2 respirator during your {commute_time} commute."
                if transport in ["Two-wheeler", "Walking", "Cycling"]
                else f"Keep vehicle windows sealed and switch air conditioning to internal cabin recirculation mode."
            )
            commute_why = (
                "Open transit exposes your respiratory tract directly to coarse roadside dust and toxic diesel exhaust plumes."
                if transport in ["Two-wheeler", "Walking", "Cycling"]
                else "Cabin recirculation prevents external road-level vehicle exhaust from being drawn into passenger compartment."
            )

            return (
                f"To effectively reduce your daily exposure to pollution in **{loc}**, prioritize respiratory shielding during transit, "
                f"create an indoor clean-air sanctuary, and time routines away from early-morning inversion spikes.\n\n"
                f"**Key Recommendations:**\n\n"
                f"1. **Respiratory In-Transit Defense**\n"
                f"   - **Action**: {commute_action}\n"
                f"   - **Why it matters**: {commute_why}\n"
                f"   - **Personalization**: Direct protection for your {transport} commute ({commute_dist}) during the {commute_time}.\n\n"
                f"2. **Indoor Air Management**\n"
                f"   - **Action**: {purifier_action}\n"
                f"   - **Why it matters**: {purifier_why}\n"
                f"   - **Personalization**: {purifier_pers}\n\n"
                f"3. **Shift High-Exposure Routine Hours**\n"
                f"   - **Action**: Reschedule outdoor errands and exercise away from early-morning inversion hours (6:00 AM – 9:30 AM) to midday (12:00 PM – 4:00 PM).\n"
                f"   - **Why it matters**: Cool morning air traps vehicle exhaust and particulate haze near the surface; midday solar warming breaks thermal inversions and disperses pollutants.\n"
                f"   - **Personalization**: Aligned with your typical daily outdoor time ({outdoor_time}).\n\n"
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
        # Category 2: Indoor Air Quality, Purifier, & Ventilation
        # -------------------------------------------------------------
        if any(w in msg for w in ["indoor", "home", "purifier", "filter", "hepa", "window", "ventilat", "room", "house", "clean air indoors", "air conditioning", "cook"]):
            if has_purifier:
                purifier_step = (
                    f"1. **Continuous Purifier Duty Cycles**\n"
                    f"   - **Action**: Run your HEPA air purifier on continuous medium speed throughout the day, ramping up to high speed during cooking or peak outdoor smog.\n"
                    f"   - **Why it matters**: Mechanical HEPA media continuously extracts fine particulate that infiltrates building envelopes, maintaining a safe indoor particulate baseline.\n"
                    f"   - **Personalization**: Directly utilizes your active home air purifier setup."
                )
            else:
                purifier_step = (
                    f"1. **Strict Elimination of Indoor Combustion**\n"
                    f"   - **Action**: Strictly avoid burning incense sticks, mosquito coils, or scented candles, and run your kitchen exhaust fan at maximum power while cooking.\n"
                    f"   - **Why it matters**: Domestic combustion produces hazardous ultrafine PM2.5 and VOCs that remain trapped indoors for hours without mechanical filtration.\n"
                    f"   - **Personalization**: Essential because your home is not currently equipped with an air purifier."
                )

            return (
                f"Improving your indoor air quality requires three coordinated actions: controlling internal combustion sources, "
                f"maintaining active mechanical filtration, and timing ventilation strictly to avoid outdoor smog infiltration.\n\n"
                f"**Key Recommendations:**\n\n"
                f"{purifier_step}\n\n"
                f"2. **Strategic Smart Ventilation Windows**\n"
                f"   - **Action**: Keep windows and balcony doors completely closed during nighttime and morning inversion hours (10:00 PM – 10:00 AM); if fresh air exchange is needed, open windows briefly (10–15 minutes) only between 1:00 PM and 3:00 PM on sunny, breezy days.\n"
                f"   - **Why it matters**: Opening windows during early-morning thermal inversions pulls dense outdoor particulate haze directly into living quarters.\n"
                f"   - **Personalization**: Calibrated for atmospheric dispersion in {loc}.\n\n"
                f"3. **Damp-Cleaning Instead of Dry Sweeping**\n"
                f"   - **Action**: Clean floors with damp microfiber mops and wipe furniture with damp cloths rather than dry broom sweeping.\n"
                f"   - **Why it matters**: Dry sweeping re-suspends settled coarse dust and fine particulate back into the breathing zone for 2 to 4 hours.\n"
                f"   - **Personalization**: Maintains clean breathing zones for your {hh_size}-member household ({children} children, {elderly} seniors).\n\n"
                f"4. **Sealing Window and Door Drafts**\n"
                f"   - **Action**: Check window seams and exterior door frames facing roadways; apply self-adhesive foam weatherstripping to block draft leakage.\n"
                f"   - **Why it matters**: Infiltration accounts for up to 60% of indoor particulate in unsealed urban homes during winter smog episodes.\n"
                f"   - **Personalization**: Supports a protective {work_env} living environment."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Category 3: Outdoor Exercise & Physical Activities
        # -------------------------------------------------------------
        if any(w in msg for w in ["exercise", "jog", "workout", "run", "walk", "outdoor", "sport", "gym", "cycl", "park", "marathon", "fitness", "cardio"]):
            is_unhealthy = (aqi is None) or (aqi > 100)
            if is_unhealthy:
                direct_ans = (
                    f"Under current conditions in **{loc}** ({cat}, US AQI {aqi if aqi else 'Elevated'}), "
                    f"strenuous outdoor exercise is not recommended today; heavy physical exertion increases minute ventilation by 4–6x, "
                    f"drastically accelerating deep lung particulate deposition."
                )
            else:
                direct_ans = (
                    f"Under current air quality in **{loc}** ({cat}, US AQI {aqi}), outdoor exercise is generally safe for healthy adults, "
                    f"though choosing green park buffers and avoiding busy road corridors is advised."
                )

            return (
                f"{direct_ans}\n\n"
                f"**Key Recommendations:**\n\n"
                f"1. **Workout Location & Intensity Adjustment**\n"
                f"   - **Action**: Shift high-intensity outdoor running or cycling to indoor bodyweight training, stationary cardio, or yoga.\n"
                f"   - **Why it matters**: High-intensity cardio triggers mouth breathing, bypassing the natural nasal filtration system and allowing PM2.5 to penetrate deep into pulmonary alveoli.\n"
                f"   - **Personalization**: Aligned with your regular exercise frequency ({exercise_freq}) and outdoor habits ({outdoor_time}).\n\n"
                f"2. **Optimal Exercise Timing Window**\n"
                f"   - **Action**: If outdoor workouts are essential, schedule them strictly between 12:00 PM and 3:30 PM, completely avoiding morning (6:00 AM – 9:30 AM) and late evening smog traps.\n"
                f"   - **Why it matters**: Solar radiation breaks nighttime ground inversions, providing the cleanest atmospheric dispersion window of the day.\n"
                f"   - **Personalization**: Takes into account current weather in {loc} ({temp if temp else 'seasonal'}°C, {weather_desc}).\n\n"
                f"3. **Dense Green Space Buffering**\n"
                f"   - **Action**: When conducting light outdoor walks, choose parks buffered by at least 200–300 meters from major roadways.\n"
                f"   - **Why it matters**: Vegetative canopies reduce localized particle counts, and distance allows concentrated tailpipe soot to dilute significantly.\n"
                f"   - **Personalization**: Tailored to your {outdoor_time} daily outdoor routine.\n\n"
                f"4. **Post-Workout Airway Clearance & Hydration**\n"
                f"   - **Action**: Maintain abundant hydration before and after workouts, and perform a gentle sterile saline nasal rinse after returning indoors.\n"
                f"   - **Why it matters**: Adequate hydration supports the mucociliary escalator, helping respiratory cilia expel inhaled particles.\n"
                f"   - **Personalization**: Supports healthy respiratory recovery for active adults."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Category 4: Commute & Transportation
        # -------------------------------------------------------------
        if any(w in msg for w in ["commute", "travel", "traffic", "route", "drive", "two-wheeler", "bike", "metro", "bus", "transit", "car", "road", "ride"]):
            if transport in ["Two-wheeler", "Walking", "Cycling"]:
                transit_action = "Wear a snug certified N95 or FFP2 respirator with tight nose clip and chin seal throughout your journey."
                transit_why = "Open commuting exposes your airways directly to roadside vehicle exhaust, resuspension dust, and diesel soot."
            else:
                transit_action = "Keep vehicle windows closed and set the ventilation system to internal cabin air recirculation mode."
                transit_why = "In-cabin recirculation prevents exterior exhaust fumes from entering the vehicle, cutting passenger particulate exposure by up to 80%."

            return (
                f"To protect your respiratory health during your daily commute by **{transport}** ({commute_dist}, {commute_time}), "
                f"prioritize direct barrier protection against roadside diesel exhaust and avoid trailing high-emission vehicles in traffic.\n\n"
                f"**Key Recommendations:**\n\n"
                f"1. **Direct In-Transit Shielding**\n"
                f"   - **Action**: {transit_action}\n"
                f"   - **Why it matters**: {transit_why}\n"
                f"   - **Personalization**: Tailored specifically to your {transport} commute over {commute_dist}.\n\n"
                f"2. **Maintain Distance from High-Emission Vehicles**\n"
                f"   - **Action**: Avoid idling directly behind diesel trucks, older buses, and auto-rickshaws; maintain a 2–3 car buffer when stopped at signals.\n"
                f"   - **Why it matters**: Peak particulate concentrations occur within 10 meters directly behind accelerating heavy diesel tailpipes.\n"
                f"   - **Personalization**: Especially critical during your {commute_time} commute.\n\n"
                f"3. **Alternative Route Planning**\n"
                f"   - **Action**: Select tree-lined secondary streets or wider bypass roads over congested arterial corridors with stop-and-go jams.\n"
                f"   - **Why it matters**: Urban street canyons trap vehicular emissions between multi-story buildings, spiking localized PM2.5 by 200–300%.\n"
                f"   - **Personalization**: Practical for your {commute_dist} transit distance.\n\n"
                f"4. **Arrival Decontamination**\n"
                f"   - **Action**: Wash your face, rinse your eyes, and clean your hands upon arriving at work; gently wipe eyewear and helmet visors.\n"
                f"   - **Why it matters**: Road soot adheres to skin, eyewear, and clothing, continuing to irritate eyes and respiratory tract after arrival.\n"
                f"   - **Personalization**: Protects your {work_env} workspace as a {occupation}."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Category 5: Family & Vulnerable Care (Children / Seniors)
        # -------------------------------------------------------------
        if any(w in msg for w in ["child", "kid", "baby", "elder", "senior", "parent", "asthma", "family", "school", "vulnerable", "grandparent"]):
            return (
                f"Protecting your household members ({children} child(ren), {elderly} senior(s)) requires aggressive indoor filtration, "
                f"strictly avoiding morning outdoor smog, and establishing school and transit safety protocols.\n\n"
                f"**Key Recommendations:**\n\n"
                f"1. **Restricting Early-Morning Outdoor Exertion for Children**\n"
                f"   - **Action**: Keep children indoors before 10:00 AM; avoid morning playground time and outdoor school sports during elevated smog.\n"
                f"   - **Why it matters**: Children's lungs are actively developing, and they inhale up to 50% more air per kilogram of body weight compared to adults.\n"
                f"   - **Personalization**: Directly protects the {children} child(ren) in your household.\n\n"
                f"2. **Dedicated Clean Sleeping Sanctuary for Seniors**\n"
                f"   - **Action**: Maintain a sealed bedroom with an active HEPA air purifier where seniors spend their resting hours.\n"
                f"   - **Why it matters**: Fine particulate matter triggers systemic vascular inflammation, elevating blood pressure and straining cardiovascular function in elderly individuals.\n"
                f"   - **Personalization**: Specifically safeguards the {elderly} senior member(s) in your home.\n\n"
                f"3. **Child-Safe Masking During School Transit**\n"
                f"   - **Action**: Provide children with certified, comfortable child-sized KN95 or KF94 masks for school bus and van travel; ensure school transport windows are shut in traffic.\n"
                f"   - **Why it matters**: School transport vehicles frequently idle in heavy traffic jams surrounded by diesel exhaust plumes.\n"
                f"   - **Personalization**: Tailored to your household routines in {loc}.\n\n"
                f"4. **Hydration & Gentle Nasal Saline Hygiene**\n"
                f"   - **Action**: Encourage children and seniors to drink warm fluids regularly throughout the day and use gentle saline nasal drops after outdoor exposure.\n"
                f"   - **Why it matters**: Dry winter air desiccates mucous membranes; saline flushes trapped particulate matter before it induces mucosal inflammation.\n"
                f"   - **Personalization**: Family-wide daily regimen for your {hh_size}-member home."
                f"{env_context_block}"
            )

        # -------------------------------------------------------------
        # Category 6: General Clean-Air & Lifestyle Inquiries
        # -------------------------------------------------------------
        return (
            f"To address your inquiry regarding clean air and lifestyle choices in **{loc}**, here are targeted, practical steps "
            f"formulated for your daily routine under current environmental conditions.\n\n"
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


recommendation_engine = RecommendationEngine()
