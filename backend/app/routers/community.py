from fastapi import APIRouter, status
from ..schemas.common import ApiResponse, FeatureDeferredResponse

router = APIRouter(prefix="/community", tags=["Community"])


@router.get(
    "/challenges",
    response_model=ApiResponse[FeatureDeferredResponse],
    status_code=status.HTTP_200_OK,
    summary="Community Challenges (Phase 1 Preparedness)",
)
def list_community_challenges():
    return ApiResponse(
        success=True,
        message="Community challenges router initialized.",
        data=FeatureDeferredResponse(
            feature_name="Community Challenges & Leaderboards",
            status="prepared_for_phase_2",
            message="Social impact challenges and community participation activate in Phase 2.",
        ),
    )
