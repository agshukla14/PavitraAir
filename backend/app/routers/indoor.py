import logging

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.i18n import resolve_language
from app.services.indoor import IndoorEngine

from ..core.database import get_db
from ..core.deps import get_current_user
from ..core.errors import format_error_detail
from ..core.rate_limiter import rate_limit_ai_endpoints
from ..models.user import User
from ..schemas.common import ApiResponse
from ..schemas.indoor import (
    IndoorGuidancePlanResponse,
    IndoorItemUpdatePayload,
    RefreshIndoorRequest,
)

logger = logging.getLogger("pavitraair.indoor")
router = APIRouter(prefix="/indoor", tags=["Indoor Air Quality Optimizer"])

indoor_engine = IndoorEngine()


@router.get(
    "/guidance",
    response_model=ApiResponse[IndoorGuidancePlanResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Indoor Air Quality Guidance",
    description="Retrieves today's personalized indoor air quality guidance, ventilation advisory, purifier strategy, and room checklists.",
)
async def get_indoor_guidance(
    request: Request,
    latitude: float | None = Query(None, ge=-90.0, le=90.0),
    longitude: float | None = Query(None, ge=-180.0, le=180.0),
    location: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        lang = resolve_language(request, current_user)
        plan = await indoor_engine.get_or_create_today_guidance(
            user=current_user,
            db=db,
            location=location,
            latitude=latitude,
            longitude=longitude,
            lang=lang,
        )
        return ApiResponse(
            success=True,
            message="Indoor air quality guidance retrieved successfully.",
            data=plan,
        )
    except Exception as e:
        logger.error(f"Error fetching indoor air guidance: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not load indoor guidance", e),
        )


@router.post(
    "/refresh",
    response_model=ApiResponse[IndoorGuidancePlanResponse],
    status_code=status.HTTP_200_OK,
    summary="Refresh Indoor Guidance",
    description="Forces regeneration of indoor air guidance and room checklists using the latest live outdoor telemetry.",
)
async def refresh_indoor_guidance(
    request: Request,
    payload: RefreshIndoorRequest | None = None,
    latitude: float | None = Query(None, ge=-90.0, le=90.0),
    longitude: float | None = Query(None, ge=-180.0, le=180.0),
    location: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    _rate_limit: None = Depends(rate_limit_ai_endpoints),
):
    lat = latitude if latitude is not None else (payload.latitude if payload else None)
    lon = longitude if longitude is not None else (payload.longitude if payload else None)
    loc = location or (payload.location if payload else None)

    try:
        lang = resolve_language(request, current_user)
        plan = await indoor_engine.regenerate_guidance(
            user=current_user,
            db=db,
            location=loc,
            latitude=lat,
            longitude=lon,
            lang=lang,
        )
        return ApiResponse(
            success=True,
            message=f"Indoor guidance refreshed successfully via {plan.generation_source}.",
            data=plan,
        )
    except Exception as e:
        logger.error(f"Error refreshing indoor guidance: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not refresh indoor guidance", e),
        )


@router.patch(
    "/items/{item_id}",
    response_model=ApiResponse[IndoorGuidancePlanResponse],
    status_code=status.HTTP_200_OK,
    summary="Toggle Indoor Action Item Completion",
    description="Updates the completion status of a room-specific indoor action item with strict user isolation.",
)
def toggle_indoor_item(
    item_id: int,
    payload: IndoorItemUpdatePayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        updated_plan = indoor_engine.toggle_item(
            user=current_user,
            db=db,
            item_id=item_id,
            is_completed=payload.is_completed,
        )
        return ApiResponse(
            success=True,
            message=f"Indoor item marked as {'completed' if payload.is_completed else 'pending'}.",
            data=updated_plan,
        )
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(ve),
        )
    except Exception as e:
        logger.error(f"Error updating indoor item {item_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not update indoor action item", e),
        )
