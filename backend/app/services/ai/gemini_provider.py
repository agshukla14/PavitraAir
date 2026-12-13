import asyncio
import json
import logging
from datetime import UTC, datetime
from typing import Any

from app.core.config import settings
from app.prompts import (
    ACTION_PLAN_SYSTEM_INSTRUCTION,
    CHAT_SYSTEM_INSTRUCTION,
    INDOOR_SYSTEM_INSTRUCTION,
    RECOMMENDATION_SYSTEM_INSTRUCTION,
)
from app.schemas.recommendation import (
    DataContext,
    PersonalizedRecommendationsResponse,
    RecommendationItem,
)

from .ai_provider import BaseAIProvider
from .gemini_prompt_builder import build_gemini_chat_prompt
from .gemini_schemas import (
    GeminiDailyPlanResponse,
    GeminiIndoorPlanResponse,
    GeminiRecsResponse,
)

logger = logging.getLogger("pavitraair.gemini")


def _language_directive(lang: str) -> str:
    """Return strict output language instructions for Hindi/Gujarati structured JSON responses."""
    if lang == "hi":
        return "\nCRITICAL LANGUAGE REQUIREMENT: Write all human-readable text fields (summary, title, description, action, reason, explanation, timing_reason, rationale, personalization, expected_benefit, limitations, ventilation_status, ventilation_summary, purifier_strategy_summary) in natural Hindi Devanagari script (हिंदी). Keep JSON keys and schema enum fields in English."
    if lang == "gu":
        return "\nCRITICAL LANGUAGE REQUIREMENT: Write all human-readable text fields (summary, title, description, action, reason, explanation, timing_reason, rationale, personalization, expected_benefit, limitations, ventilation_status, ventilation_summary, purifier_strategy_summary) in natural Gujarati script (ગુજરાતી). Keep JSON keys and schema enum fields in English."
    return ""


class GeminiProvider(BaseAIProvider):
    """
    Google Gemini provider utilizing the official google-genai SDK.
    Supports official gemini-3.6-flash with resilient fallback to gemini-3.5-flash / gemini-3.6-pro.
    Documentation: https://ai.google.dev/gemini-api/docs/models
    """

    SUPPORTED_MODELS: list[str] = list(dict.fromkeys([settings.GEMINI_MODEL, *settings.GEMINI_FALLBACK_MODELS]))

    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.model = settings.GEMINI_MODEL or "gemini-3.6-flash"
        self.timeout = settings.AI_REQUEST_TIMEOUT_SECONDS
        self._client = None
        self.last_call_succeeded: bool | None = None
        self.last_error: str | None = None

        if self.api_key and self.api_key.strip():
            try:
                from google import genai

                self._client = genai.Client(api_key=self.api_key.strip())
                logger.info(f"Initialized Google GenAI client with model: {self.model}")
            except Exception as e:
                logger.warning(f"Could not initialize google.genai Client: {e}")
                self._client = None

    def is_configured(self) -> bool:
        """Returns True only if an API key is provided and client initialized."""
        return bool(self._client and self.api_key and self.api_key.strip())

    async def generate_recommendations(
        self,
        context: dict[str, Any],
        lang: str = "en",
    ) -> PersonalizedRecommendationsResponse:
        """
        Generate personalized recommendations using Google Gemini with structured JSON output.
        """
        if not self.is_configured():
            raise RuntimeError("Gemini AI Provider is not configured with an API key.")

        from google.genai import types

        user_prompt = f"""
USER PROFILE & LIFESTYLE CONTEXT:
<user_input>
{json.dumps(context, indent=2)}
</user_input>

Generate 3 to 5 hyper-personalized recommendations tailored to this user's live environmental readings, commute habits, and family demographics. Output valid JSON only.{_language_directive(lang)}
"""

        config_kwargs = {
            "response_mime_type": "application/json",
            "system_instruction": RECOMMENDATION_SYSTEM_INSTRUCTION,
            "temperature": 0.3,
            "response_schema": GeminiRecsResponse,
        }

        try:
            response = await self._call_model_with_fallback(
                prompt=user_prompt,
                config=types.GenerateContentConfig(**config_kwargs),
            )

            response_text = response.text
            if not response_text:
                raise ValueError("Empty response received from Gemini.")

            raw_data = json.loads(response_text)
            if lang in {"hi", "gu"}:
                from app.i18n import verify_language_script

                if not verify_language_script(str(raw_data.get("summary") or ""), lang):
                    raise ValueError(f"Gemini recommendations failed script check for '{lang}'.")
            raw_recs = raw_data.get("recommendations", [])
            items: list[RecommendationItem] = []
            for idx, r in enumerate(raw_recs[: settings.MAX_RECOMMENDATIONS_COUNT]):
                item_id = r.get("id") or f"rec_gemini_{idx + 1}"
                items.append(
                    RecommendationItem(
                        id=item_id,
                        title=r.get("title", "Clean Air Action"),
                        description=r.get("description", ""),
                        category=r.get("category", "daily_lifestyle"),
                        priority=r.get("priority", "medium"),
                        action=r.get("action", "Review daily exposure."),
                        reason=r.get("reason", "Environmental conditions warrant caution."),
                        personalization=r.get("personalization", "Tailored to your daily routine."),
                        environmental_context=r.get(
                            "environmental_context", f"US AQI {context.get('environmental', {}).get('aqi', 'N/A')}"
                        ),
                        difficulty=r.get("difficulty", "easy"),
                        expected_benefit=r.get("expected_benefit", "Supports lower particulate exposure."),
                        time_period=r.get("time_period"),
                    )
                )

            env = context.get("environmental", {})
            data_ctx = DataContext(
                location=env.get("location", "Your Location"),
                latitude=env.get("latitude"),
                longitude=env.get("longitude"),
                aqi=env.get("aqi"),
                aqi_category=env.get("aqi_category"),
                pm25=env.get("pm25"),
                pm10=env.get("pm10"),
                aqi_source="Open-Meteo",
                aqi_standard="US AQI (EPA Breakpoints)",
                weather_description=env.get("weather_description"),
                temperature=env.get("temperature"),
                humidity=env.get("humidity"),
                wind_speed=env.get("wind_speed"),
                wind_compass=env.get("wind_compass"),
                generated_at=datetime.now(UTC).isoformat(),
            )

            return PersonalizedRecommendationsResponse(
                summary=raw_data.get("summary", "Personalized clean air advice generated by Gemini."),
                overall_status=raw_data.get("overall_status", "moderate"),
                recommendations=items,
                generation_source="gemini",
                data_context=data_ctx,
                limitations=raw_data.get(
                    "limitations",
                    [
                        "Data reflects US EPA AQI breakpoints and Open-Meteo atmospheric model estimates.",
                        "Guidance is preventive environmental advice, not individual medical advice.",
                    ],
                ),
            )

        except TimeoutError:
            logger.warning(f"Gemini API request timed out after {self.timeout}s.")
            raise TimeoutError(f"Gemini API request timed out after {self.timeout}s.")
        except Exception as e:
            logger.error(f"Gemini recommendation generation error: {e}")
            raise e

    async def generate_daily_action_plan(
        self,
        context: dict[str, Any],
        lang: str = "en",
    ) -> dict[str, Any]:
        """
        Generate time-structured daily action plan (morning, afternoon, evening) using Gemini.
        Returns parsed dictionary with 'summary', 'overall_status', and 'items'.
        """
        if not self.is_configured():
            raise RuntimeError("Gemini AI Provider is not configured.")

        from google.genai import types

        prompt = f"""
USER PROFILE & LIFESTYLE CONTEXT:
<user_input>
{json.dumps(context, indent=2)}
</user_input>

Generate a personalized 6-item Daily Action Plan (2 morning, 2 afternoon, 2 evening) tailored to this user's live environmental metrics and routine. Output valid JSON only.{_language_directive(lang)}
"""

        config_kwargs = {
            "response_mime_type": "application/json",
            "system_instruction": ACTION_PLAN_SYSTEM_INSTRUCTION,
            "temperature": 0.3,
            "response_schema": GeminiDailyPlanResponse,
        }

        try:
            response = await self._call_model_with_fallback(
                prompt=prompt,
                config=types.GenerateContentConfig(**config_kwargs),
            )

            response_text = response.text
            if not response_text:
                raise ValueError("Empty response received from Gemini for daily action plan.")

            data = json.loads(response_text)
            if lang in {"hi", "gu"}:
                from app.i18n import verify_language_script

                if not verify_language_script(str(data.get("summary") or ""), lang):
                    raise ValueError(f"Gemini action plan failed script check for '{lang}'.")
            return data
        except TimeoutError:
            logger.warning(f"Gemini API request timed out after {self.timeout}s during action plan generation.")
            raise TimeoutError(f"Action plan generation timed out after {self.timeout}s.")
        except Exception as e:
            logger.error(f"Gemini action plan generation error: {e}")
            raise e

    async def generate_indoor_guidance(
        self,
        context: dict[str, Any],
        lang: str = "en",
    ) -> dict[str, Any]:
        """
        Generate indoor air quality optimizer guidance (ventilation advisory, purifier strategy, zone actions).
        """
        if not self.is_configured():
            raise RuntimeError("Gemini AI Provider is not configured.")

        from google.genai import types

        prompt = f"""
USER PROFILE & LIFESTYLE CONTEXT:
<user_input>
{json.dumps(context, indent=2)}
</user_input>

Generate a personalized Indoor Air Quality Optimizer plan tailored to this user's live outdoor environmental metrics, air purifier possession, and household composition. Output valid JSON only.{_language_directive(lang)}
"""

        config_kwargs = {
            "response_mime_type": "application/json",
            "system_instruction": INDOOR_SYSTEM_INSTRUCTION,
            "temperature": 0.3,
            "response_schema": GeminiIndoorPlanResponse,
        }

        try:
            response = await self._call_model_with_fallback(
                prompt=prompt,
                config=types.GenerateContentConfig(**config_kwargs),
            )

            response_text = response.text
            if not response_text:
                raise ValueError("Empty response received from Gemini for indoor guidance.")

            data = json.loads(response_text)
            if lang in {"hi", "gu"}:
                from app.i18n import verify_language_script

                if not (
                    verify_language_script(str(data.get("ventilation_summary") or ""), lang)
                    and verify_language_script(str(data.get("ventilation_status") or ""), lang)
                ):
                    raise ValueError(f"Gemini indoor guidance failed script check for '{lang}'.")
            return data
        except TimeoutError:
            logger.warning(f"Gemini API request timed out after {self.timeout}s during indoor guidance generation.")
            raise TimeoutError(f"Indoor guidance generation timed out after {self.timeout}s.")
        except Exception as e:
            logger.error(f"Gemini indoor guidance generation error: {e}")
            raise e

    async def generate_chat_response(
        self,
        message: str,
        context: dict[str, Any],
        history: list[dict[str, str]],
        language: str = "en",
    ) -> str:
        """
        Generate conversational response for the Air Quality Assistant.
        Enforces dynamic location fidelity, comparison queries, and follow-up continuity.
        """
        if not self.is_configured():
            raise RuntimeError("Gemini AI Provider is not configured.")

        from google.genai import types

        prompt = build_gemini_chat_prompt(
            message=message,
            context=context,
            history=history,
            language=language,
        )

        try:
            response = await self._call_model_with_fallback(
                prompt=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=CHAT_SYSTEM_INSTRUCTION,
                    temperature=0.3,
                ),
            )
            text = (response.text or "").strip()
            if not text:
                return "I'm unable to process that question right now. Please try again."

            if language in {"hi", "gu"}:
                from app.i18n import verify_language_script

                if not verify_language_script(text, language):
                    lang_name = "Hindi Devanagari script (हिंदी)" if language == "hi" else "Gujarati script (ગુજરાતી)"
                    logger.warning(
                        f"Gemini output for {language} failed script verification. Retrying with strict directive..."
                    )
                    strict_prompt = (
                        f"CRITICAL: Output MUST be entirely in {lang_name}. Do NOT output in English.\n\n" + prompt
                    )
                    retry_resp = await self._call_model_with_fallback(
                        prompt=strict_prompt,
                        config=types.GenerateContentConfig(
                            system_instruction=CHAT_SYSTEM_INSTRUCTION,
                            temperature=0.2,
                        ),
                    )
                    text = (retry_resp.text or "").strip()
                    if not verify_language_script(text, language):
                        raise ValueError(
                            f"Gemini output failed script verification for language '{language}'. Engaging fallback."
                        )

            return text
        except TimeoutError:
            raise TimeoutError("Assistant request timed out. Please try asking again.")
        except Exception as e:
            logger.error(f"Gemini chat error: {e}")
            raise e

    async def _call_model_with_fallback(self, prompt: str, config: Any) -> Any:
        """
        Executes generate_content with up to 3 model attempts (primary + fallback models).
        Timeout is capped at 15s per model call. Fallback models are read from settings.GEMINI_FALLBACK_MODELS.
        """
        models_to_try = [self.model]
        for candidate in settings.GEMINI_FALLBACK_MODELS:
            if candidate != self.model and candidate not in models_to_try and len(models_to_try) < 3:
                models_to_try.append(candidate)

        timeout = min(settings.AI_REQUEST_TIMEOUT_SECONDS, 15.0)

        last_error = None
        for model_name in models_to_try:
            try:
                response = await asyncio.wait_for(
                    self._client.aio.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config=config,
                    ),
                    timeout=timeout,
                )
                if model_name != self.model:
                    logger.warning(
                        f"Primary Gemini model returned error or was unavailable; fallback to '{model_name}' succeeded."
                    )
                self.last_call_succeeded = True
                self.last_error = None
                return response
            except Exception as e:
                err_str = str(e)
                last_error = e
                logger.warning(
                    f"Gemini model '{model_name}' request failed ({err_str[:160]}). "
                    f"Attempting fallback model if available..."
                )
                continue

        self.last_call_succeeded = False
        self.last_error = str(last_error)
        raise last_error
