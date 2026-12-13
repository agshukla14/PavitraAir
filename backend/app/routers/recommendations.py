import time
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.orm import Session

from app.i18n import resolve_language
from app.services.recommendations import recommendation_engine

from ..core.config import settings
from ..core.database import get_db
from ..core.deps import get_current_user
from ..core.rate_limiter import rate_limit_ai_endpoints
from ..models.user import User
from ..schemas.common import ApiResponse
from ..schemas.recommendation import (
    ChatRequest,
    ChatResponse,
    PersonalizedRecommendationsResponse,
    RecommendationHistoryItem,
    RecommendationProviderStatus,
)

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])

# In-memory TTL cache for personalized recommendations
# Key: (user_id, lat_bucket_0.05, lon_bucket_0.05, hour_of_day) -> (cached_at_epoch, response_data)
_recommendations_cache: dict[tuple[int, float, float, int], tuple[float, PersonalizedRecommendationsResponse]] = {}
CACHE_TTL_SECONDS = 15 * 60  # 15-minute TTL


def clear_recommendations_cache() -> None:
    """Clears the in-memory recommendations cache (useful for test isolation)."""
    _recommendations_cache.clear()


@router.get(
    "/status",
    response_model=ApiResponse[RecommendationProviderStatus],
    status_code=status.HTTP_200_OK,
    summary="Get Recommendation Provider Status",
    description="Check availability of Gemini AI provider and deterministic fallback engine without exposing secrets.",
)
def get_recommendation_provider_status():
    status_info = recommendation_engine.get_status()
    if not settings.DEBUG:
        status_info = RecommendationProviderStatus(
            provider=status_info.provider,
            model="[hidden in production]",
            is_configured=status_info.is_configured,
            fallback_available=status_info.fallback_available,
            features=status_info.features,
            last_gemini_call_succeeded=None,
            last_gemini_error=None,
        )
    return ApiResponse(
        success=True,
        message="Recommendation provider status retrieved.",
        data=status_info,
    )


@router.get(
    "/personalized",
    response_model=ApiResponse[PersonalizedRecommendationsResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Personalized Clean Air Recommendations",
    description="Generates lifestyle recommendations combining live AQI, weather conditions, household demographics, and commute habits.",
)
async def get_personalized_recommendations(
    request: Request,
    latitude: float | None = Query(None, ge=-90.0, le=90.0, description="Optional override latitude"),
    longitude: float | None = Query(None, ge=-180.0, le=180.0, description="Optional override longitude"),
    location: str | None = Query(None, max_length=120, description="Optional override location name"),
    refresh: bool = Query(False, description="Force bypass cache and regenerate recommendations"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    _rate_limit: None = Depends(rate_limit_ai_endpoints),
):
    now = time.time()
    now_utc = datetime.now(UTC)
    hour_of_day = now_utc.hour
    lang = resolve_language(request, current_user)

    # Resolve coordinates for bucket calculation
    lat_val = latitude
    lon_val = longitude
    if lat_val is None and current_user.profile and current_user.profile.latitude is not None:
        lat_val = current_user.profile.latitude
    if lon_val is None and current_user.profile and current_user.profile.longitude is not None:
        lon_val = current_user.profile.longitude

    lat_bucket = round(round((lat_val or 0.0) / 0.05) * 0.05, 4)
    lon_bucket = round(round((lon_val or 0.0) / 0.05) * 0.05, 4)
    cache_key = (current_user.id, lat_bucket, lon_bucket, hour_of_day, lang)

    if not refresh and cache_key in _recommendations_cache:
        cached_time, cached_data = _recommendations_cache[cache_key]
        if now - cached_time < CACHE_TTL_SECONDS:
            return ApiResponse(
                success=True,
                message=f"Personalized recommendations retrieved from cache (source: {cached_data.generation_source}).",
                data=cached_data,
            )

    recommendations_resp = await recommendation_engine.get_personalized_recommendations(
        user=current_user,
        db=db,
        latitude=latitude,
        longitude=longitude,
        location_name=location,
        lang=lang,
    )

    _recommendations_cache[cache_key] = (now, recommendations_resp)

    return ApiResponse(
        success=True,
        message=f"Personalized recommendations generated via {recommendations_resp.generation_source}.",
        data=recommendations_resp,
    )


@router.get(
    "/history",
    response_model=ApiResponse[list[RecommendationHistoryItem]],
    status_code=status.HTTP_200_OK,
    summary="Get User Recommendation History",
    description="Retrieve past generated recommendation records for the authenticated user.",
)
def get_recommendation_history(
    limit: int = Query(10, ge=1, le=50, description="Number of historical records to return"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    history = recommendation_engine.get_user_history(
        user=current_user,
        db=db,
        limit=limit,
    )

    return ApiResponse(
        success=True,
        message=f"Retrieved {len(history)} recommendation history records.",
        data=history,
    )


@router.post(
    "/chat",
    response_model=ApiResponse[ChatResponse],
    status_code=status.HTTP_200_OK,
    summary="Air Quality Assistant Conversational Query",
    description="Ask follow-up questions about outdoor exposure, indoor purification, or commute adjustments.",
)
async def chat_with_assistant(
    payload: ChatRequest,
    latitude: float | None = Query(None, ge=-90.0, le=90.0),
    longitude: float | None = Query(None, ge=-180.0, le=180.0),
    location: str | None = Query(None, max_length=120),
    current_user: User = Depends(get_current_user),
    _rate_limit: None = Depends(rate_limit_ai_endpoints),
):
    lat = latitude if latitude is not None else payload.latitude
    lon = longitude if longitude is not None else payload.longitude
    loc = location or payload.location
    lang = payload.language or "en"
    # Auto-detect native Gujarati/Devanagari script when client left language as 'en'
    if lang == "en":
        if any("\u0a80" <= ch <= "\u0aff" for ch in payload.message):
            lang = "gu"
        elif any("\u0900" <= ch <= "\u097f" for ch in payload.message):
            lang = "hi"

    chat_resp = await recommendation_engine.answer_chat_query(
        user=current_user,
        message=payload.message,
        history=payload.history or [],
        latitude=lat,
        longitude=lon,
        location_name=loc,
        language=lang,
    )

    return ApiResponse(
        success=True,
        message="Assistant response generated successfully.",
        data=chat_resp,
    )
