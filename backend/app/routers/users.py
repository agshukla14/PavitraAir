from fastapi import APIRouter, status
from ..schemas.common import ApiResponse, FeatureDeferredResponse

router = APIRouter(prefix="/users", tags=["Users"])


@router.get(
    "/me",
    response_model=ApiResponse[FeatureDeferredResponse],
    status_code=status.HTTP_200_OK,
    summary="Get User Profile (Phase 1 Preparedness)",
)
def get_current_user_profile():
    return ApiResponse(
        success=True,
        message="User profile endpoint structure initialized.",
        data=FeatureDeferredResponse(
            feature_name="User Profile Service",
            status="prepared_for_phase_2",
            message="User profile fetching and personalization logic will connect in Phase 2.",
        ),
    )
