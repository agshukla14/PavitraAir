from fastapi import APIRouter, status
from ..schemas.common import ApiResponse, FeatureDeferredResponse
from ..schemas.user import UserCreate, UserLogin

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=ApiResponse[FeatureDeferredResponse],
    status_code=status.HTTP_200_OK,
    summary="User Registration (Phase 1 Preparedness)",
    description="Validates registration payload format. User entity model & DB migration ready for Phase 2 activation.",
)
def register_user(payload: UserCreate):
    """
    Registration endpoint structure.
    Phase 1 establishes schema and data model contracts.
    """
    return ApiResponse(
        success=True,
        message="Registration request validated successfully.",
        data=FeatureDeferredResponse(
            feature_name="User Authentication & Hashing",
            status="prepared_for_phase_2",
            message=f"Registration received for {payload.email}. User database schema is prepared.",
            supported_parameters={"email": payload.email, "full_name": payload.full_name},
        ),
    )


@router.post(
    "/login",
    response_model=ApiResponse[FeatureDeferredResponse],
    status_code=status.HTTP_200_OK,
    summary="User Login (Phase 1 Preparedness)",
    description="Receives credentials for validation. Session and JWT issuance activates in Phase 2.",
)
def login_user(payload: UserLogin):
    """
    Login endpoint structure.
    """
    return ApiResponse(
        success=True,
        message="Credentials schema validated.",
        data=FeatureDeferredResponse(
            feature_name="JWT Token Issuance",
            status="prepared_for_phase_2",
            message=f"Authentication requested for {payload.email}. Auth provider will issue tokens in Phase 2.",
            supported_parameters={"email": payload.email},
        ),
    )
