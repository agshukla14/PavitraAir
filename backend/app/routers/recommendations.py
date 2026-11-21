from typing import Optional, List
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from ..core.database import get_db
from ..core.deps import get_current_user
from ..core.rate_limiter import rate_limit_ai_endpoints
from ..models.user import User
from ..schemas.common import ApiResponse
from ..schemas.recommendation import (
    PersonalizedRecommendationsResponse,
    RecommendationHistoryItem,
    ChatRequest,
    ChatResponse,
    RecommendationProviderStatus,
)
from ..services.recommendation_engine import recommendation_engine

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])


@router.get(
    "/status",
    response_model=ApiResponse[RecommendationProviderStatus],
    status_code=status.HTTP_200_OK,
    summary="Get Recommendation Provider Status",
    description="Check availability of Gemini AI provider and deterministic fallback engine without exposing secrets.",
)
def get_recommendation_provider_status():
    status_info = recommendation_engine.get_status()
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
    latitude: Optional[float] = Query(None, ge=-90.0, le=90.0, description="Optional override latitude"),
    longitude: Optional[float] = Query(None, ge=-180.0, le=180.0, description="Optional override longitude"),
    location: Optional[str] = Query(None, description="Optional override location name"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    _rate_limit: None = Depends(rate_limit_ai_endpoints),
):
    recommendations_resp = await recommendation_engine.get_personalized_recommendations(
        user=current_user,
        db=db,
        latitude=latitude,
        longitude=longitude,
        location_name=location,
    )

    return ApiResponse(
        success=True,
        message=f"Personalized recommendations generated via {recommendations_resp.generation_source}.",
        data=recommendations_resp,
    )


@router.get(
    "/history",
    response_model=ApiResponse[List[RecommendationHistoryItem]],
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
    latitude: Optional[float] = Query(None, ge=-90.0, le=90.0),
    longitude: Optional[float] = Query(None, ge=-180.0, le=180.0),
    location: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    _rate_limit: None = Depends(rate_limit_ai_endpoints),
):
    lat = latitude if latitude is not None else payload.latitude
    lon = longitude if longitude is not None else payload.longitude
    loc = location or payload.location

    chat_resp = await recommendation_engine.answer_chat_query(
        user=current_user,
        message=payload.message,
        history=payload.history or [],
        latitude=lat,
        longitude=lon,
        location_name=loc,
    )

    return ApiResponse(
        success=True,
        message="Assistant response generated successfully.",
        data=chat_resp,
    )
