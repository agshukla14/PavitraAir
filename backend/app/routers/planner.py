import logging

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.i18n import resolve_language
from app.services.planner import ActionPlanEngine

from ..core.database import get_db
from ..core.deps import get_current_user
from ..core.errors import format_error_detail
from ..core.rate_limiter import rate_limit_ai_endpoints
from ..models.user import User
from ..schemas.action_plan import (
    ActionItemUpdatePayload,
    DailyActionPlanResponse,
    GeneratePlanRequest,
)
from ..schemas.common import ApiResponse

logger = logging.getLogger("pavitraair.planner")
router = APIRouter(prefix="/planner", tags=["Daily Action Planner"])

planner_engine = ActionPlanEngine()


@router.get(
    "/today",
    response_model=ApiResponse[DailyActionPlanResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Today's Daily Action Plan",
    description="Retrieves today's personalized daily action plan checklist or generates one if none exists.",
)
async def get_today_plan(
    request: Request,
    latitude: float | None = Query(None, ge=-90.0, le=90.0),
    longitude: float | None = Query(None, ge=-180.0, le=180.0),
    location: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        lang = resolve_language(request, current_user)
        plan = await planner_engine.get_or_create_today_plan(
            user=current_user,
            db=db,
            location=location,
            latitude=latitude,
            longitude=longitude,
            lang=lang,
        )
        return ApiResponse(
            success=True,
            message="Today's action plan retrieved successfully.",
            data=plan,
        )
    except Exception as e:
        logger.error(f"Error fetching today's action plan: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not load today's action plan", e),
        )


@router.post(
    "/generate",
    response_model=ApiResponse[DailyActionPlanResponse],
    status_code=status.HTTP_200_OK,
    summary="Regenerate Today's Action Plan",
    description="Forces regeneration of today's checklist with fresh environmental data and Gemini AI / rule-based engine.",
)
async def generate_action_plan(
    request: Request,
    payload: GeneratePlanRequest | None = None,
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
        plan = await planner_engine.regenerate_plan(
            user=current_user,
            db=db,
            location=loc,
            latitude=lat,
            longitude=lon,
            lang=lang,
        )
        return ApiResponse(
            success=True,
            message=f"Action plan regenerated successfully via {plan.generation_source}.",
            data=plan,
        )
    except Exception as e:
        logger.error(f"Error regenerating action plan: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not generate action plan", e),
        )


@router.patch(
    "/items/{item_id}",
    response_model=ApiResponse[DailyActionPlanResponse],
    status_code=status.HTTP_200_OK,
    summary="Toggle Action Item Completion",
    description="Updates the completion status of an action item and returns the updated plan progress.",
)
def toggle_action_item(
    item_id: int,
    payload: ActionItemUpdatePayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        updated_plan = planner_engine.toggle_item(
            user=current_user,
            db=db,
            item_id=item_id,
            is_completed=payload.is_completed,
        )
        return ApiResponse(
            success=True,
            message=f"Action item marked as {'completed' if payload.is_completed else 'pending'}.",
            data=updated_plan,
        )
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(ve),
        )
    except Exception as e:
        logger.error(f"Error updating action item {item_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not update action item", e),
        )
