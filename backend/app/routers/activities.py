from fastapi import APIRouter, status
from ..schemas.common import ApiResponse, FeatureDeferredResponse

router = APIRouter(prefix="/activities", tags=["Activities"])


@router.get(
    "",
    response_model=ApiResponse[FeatureDeferredResponse],
    status_code=status.HTTP_200_OK,
    summary="User Sustainable Activities (Phase 1 Preparedness)",
)
def list_user_activities():
    return ApiResponse(
        success=True,
        message="User activities router initialized.",
        data=FeatureDeferredResponse(
            feature_name="Sustainable Activity Tracking",
            status="prepared_for_phase_2",
            message="Activity logging and CO2 reduction calculations will be activated in Phase 2.",
        ),
    )
