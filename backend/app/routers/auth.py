from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..core.database import get_db
from ..core.config import settings
from ..core.security import hash_password, verify_password, create_access_token
from ..core.deps import get_current_user
from ..models.user import User, UserProfile
from ..schemas.common import ApiResponse
from ..schemas.user import UserCreate, UserLogin, TokenResponse, UserResponse
from ..services.user_service import build_user_response

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=ApiResponse[TokenResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Register New User",
    description="Registers a new user account with hashed password and generates a JWT access token.",
)
def register_user(payload: UserCreate, db: Session = Depends(get_db)):
    # 1. Normalize and check email uniqueness
    normalized_email = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists.",
        )

    # 2. Hash password with bcrypt
    hashed_pwd = hash_password(payload.password)

    # 3. Create User entity
    user = User(
        email=normalized_email,
        full_name=payload.full_name.strip(),
        password_hash=hashed_pwd,
        is_active=True,
    )
    db.add(user)
    db.flush()  # Allocate user.id

    # 4. Create initial UserProfile entity
    profile = UserProfile(
        user_id=user.id,
        onboarding_completed=False,
        household_size=1,
    )
    db.add(profile)
    db.commit()
    db.refresh(user)

    # 5. Issue JWT access token
    expires_in_seconds = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    access_token = create_access_token(
        subject=user.id,
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )

    user_data = build_user_response(user)
    token_response = TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=expires_in_seconds,
        user=user_data,
    )

    return ApiResponse(
        success=True,
        message="Account registered successfully.",
        data=token_response,
    )


@router.post(
    "/login",
    response_model=ApiResponse[TokenResponse],
    status_code=status.HTTP_200_OK,
    summary="User Login",
    description="Authenticates credentials and returns a JWT access token.",
)
def login_user(payload: UserLogin, db: Session = Depends(get_db)):
    normalized_email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == normalized_email).first()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact support.",
        )

    expires_in_seconds = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    access_token = create_access_token(
        subject=user.id,
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )

    user_data = build_user_response(user)
    token_response = TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=expires_in_seconds,
        user=user_data,
    )

    return ApiResponse(
        success=True,
        message="Login successful.",
        data=token_response,
    )


@router.post(
    "/logout",
    response_model=ApiResponse[dict],
    status_code=status.HTTP_200_OK,
    summary="User Logout",
    description="Clears client authentication state.",
)
def logout_user():
    return ApiResponse(
        success=True,
        message="Logged out successfully.",
        data={"status": "session_terminated"},
    )


@router.get(
    "/me",
    response_model=ApiResponse[UserResponse],
    status_code=status.HTTP_200_OK,
    summary="Get Current Authenticated User",
    description="Returns current authenticated user details, profile, household, and lifestyle preferences.",
)
def get_current_user_account(current_user: User = Depends(get_current_user)):
    user_data = build_user_response(current_user)
    return ApiResponse(
        success=True,
        message="Current user account retrieved.",
        data=user_data,
    )
