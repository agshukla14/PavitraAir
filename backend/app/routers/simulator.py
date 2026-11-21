import logging
from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from ..core.database import get_db
from ..core.deps import get_current_user
from ..models.user import User
from ..schemas.common import ApiResponse
from ..schemas.simulator import (
    SimulatorScenarioRequest,
    SimulatorRunResponse,
    SimulatorDefaultsResponse,
)
from ..services.simulator_engine import SimulatorEngine

logger = logging.getLogger("pavitraair.simulator")

router = APIRouter(prefix="/simulator", tags=["What-If Simulator"])


@router.get(
    "/defaults",
    response_model=ApiResponse[SimulatorDefaultsResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Pre-Populated What-If Simulation Defaults",
)
async def get_simulator_defaults(
    location: Optional[str] = Query(None, description="Optional city/location name override"),
    latitude: Optional[float] = Query(None, description="Optional latitude override"),
    longitude: Optional[float] = Query(None, description="Optional longitude override"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Returns baseline simulation defaults personalized to the authenticated user's
    saved profile commute mode and distance, alongside live city air quality telemetry.
    """
    defaults = await SimulatorEngine.get_defaults_for_user(
        user=current_user,
        db=db,
        location_override=location,
        lat_override=latitude,
        lon_override=longitude,
    )
    return ApiResponse(
        success=True,
        message="Simulation defaults retrieved successfully.",
        data=defaults,
    )


@router.post(
    "/run",
    response_model=ApiResponse[SimulatorRunResponse],
    status_code=status.HTTP_200_OK,
    summary="Run What-If Scenario Simulation",
)
async def run_simulation_scenario(
    payload: SimulatorScenarioRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Executes a multi-parameter what-if scenario comparing personal commute options,
    WFH scaling, and off-peak timing against live city air quality and empirical Indian cost/carbon metrics.
    """
    result = await SimulatorEngine.run_simulation(
        user=current_user,
        request=payload,
        db=db,
    )
    return ApiResponse(
        success=True,
        message="Simulation executed successfully.",
        data=result,
    )
