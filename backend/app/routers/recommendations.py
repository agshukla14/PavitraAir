from fastapi import APIRouter, status
from ..schemas.common import ApiResponse, FeatureDeferredResponse

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])


@router.get(
    "/daily",
    response_model=ApiResponse[FeatureDeferredResponse],
    status_code=status.HTTP_200_OK,
    summary="Daily Recommendations (Phase 1 Preparedness)",
)
def get_daily_recommendations():
    return ApiResponse(
        success=True,
        message="Recommendations router initialized.",
        data=FeatureDeferredResponse(
            feature_name="GenAI Recommendation Engine",
            status="prepared_for_phase_2",
            message="Gemini AI and rule-based recommendation pipeline scheduled for Phase 2.",
        ),
    )
