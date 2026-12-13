import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.services.impact import ImpactEngine

from ..core.database import get_db
from ..core.deps import get_current_user
from ..core.errors import format_error_detail
from ..models.user import User
from ..schemas.common import ApiResponse
from ..schemas.impact import (
    EmissionFactorItem,
    ImpactSummaryResponse,
    LogActionRequest,
    SustainabilityActionLogSchema,
)

logger = logging.getLogger("pavitraair.impact")
router = APIRouter(prefix="/impact", tags=["Environmental Impact Calculator"])

impact_engine = ImpactEngine()


@router.get(
    "/summary",
    response_model=ApiResponse[ImpactSummaryResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Environmental Impact & Commute Footprint Summary",
    description="Calculates user baseline carbon footprint, mode comparison table, and cumulative logged carbon savings.",
)
def get_impact_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        summary = impact_engine.get_user_summary(user=current_user, db=db)
        return ApiResponse(
            success=True,
            message="Environmental impact summary computed successfully.",
            data=summary,
        )
    except Exception as e:
        logger.error(f"Error computing impact summary for user {current_user.id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not compute environmental impact summary", e),
        )


@router.get(
    "/factors",
    response_model=ApiResponse[list[EmissionFactorItem]],
    status_code=status.HTTP_200_OK,
    summary="Get Documented Emission Factors",
    description="Returns emission factors in kg CO2e/passenger-km with citations and methodology descriptions.",
)
def get_emission_factors():
    factors = impact_engine.get_emission_factors()
    return ApiResponse(
        success=True,
        message="Documented emission factors retrieved.",
        data=factors,
    )


@router.post(
    "/log",
    response_model=ApiResponse[SustainabilityActionLogSchema],
    status_code=status.HTTP_201_CREATED,
    summary="Log a Sustainable Transit or Climate Action",
    description="Logs an eco-friendly transit choice, deterministically calculates CO2 saved, and persists it.",
)
def log_sustainability_action(
    payload: LogActionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        new_log = impact_engine.log_action(user=current_user, db=db, payload=payload)
        return ApiResponse(
            success=True,
            message=f"Action logged! Saved {new_log.co2_saved_kg:.2f} kg of CO2e.",
            data=new_log,
        )
    except Exception as e:
        logger.error(f"Error logging sustainability action: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not log sustainability action", e),
        )


@router.delete(
    "/log/{log_id}",
    response_model=ApiResponse[bool],
    status_code=status.HTTP_200_OK,
    summary="Delete a Logged Sustainable Action",
    description="Deletes an action log belonging to the authenticated user with strict user data isolation.",
)
def delete_sustainability_action(
    log_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        impact_engine.delete_action(user=current_user, db=db, log_id=log_id)
        return ApiResponse(
            success=True,
            message="Action log deleted successfully.",
            data=True,
        )
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(ve),
        )
    except Exception as e:
        logger.error(f"Error deleting action log {log_id}: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=format_error_detail("Could not delete action log", e),
        )
