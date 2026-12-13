import logging
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.services.users import build_user_response

from ..core.config import settings
from ..core.database import get_db
from ..core.deps import get_current_user
from ..core.rate_limiter import check_auth_login_rate_limits, rate_limit_auth_register
from ..core.security import (
    clear_auth_cookies,
    create_access_token,
    create_refresh_token,
    decode_access_token,
    decode_refresh_token,
    hash_password,
    is_token_revoked,
    mask_email,
    revoke_token,
    set_auth_cookies,
    verify_password,
)
from ..models.user import User, UserProfile
from ..schemas.common import ApiResponse
from ..schemas.user import TokenRefreshRequest, TokenResponse, UserCreate, UserLogin, UserResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])
auth_logger = logging.getLogger("pavitraair.auth")


@router.post(
    "/register",
    response_model=ApiResponse[TokenResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Register New User",
    description="Registers a new user account with hashed password, returns access token, and sets rotating refresh cookie.",
)
def register_user(
    payload: UserCreate,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    _rate_limit: None = Depends(rate_limit_auth_register),
):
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

    # 5. Issue JWT tokens
    expires_in_seconds = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    access_token = create_access_token(
        subject=user.id,
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    refresh_token = create_refresh_token(subject=user.id)

    # Set secure HttpOnly cookies
    set_auth_cookies(response, refresh_token)

    user_data = build_user_response(user)
    token_response = TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=expires_in_seconds,
        refresh_token=refresh_token,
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
    description="Authenticates credentials, returns access token, and sets rotating refresh cookie.",
)
def login_user(
    payload: UserLogin,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    client_ip = request.client.host if request.client else "anonymous"
    try:
        check_auth_login_rate_limits(request, payload.email)
    except HTTPException as exc:
        if exc.status_code == status.HTTP_429_TOO_MANY_REQUESTS:
            auth_logger.warning(
                "Auth failure: reason=rate_limited email=%s ip=%s",
                mask_email(payload.email),
                client_ip,
            )
        raise exc

    normalized_email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == normalized_email).first()

    if not user:
        auth_logger.info(
            "Auth failure: reason=unknown_email email=%s ip=%s",
            mask_email(normalized_email),
            client_ip,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not verify_password(payload.password, user.password_hash, user_id=user.id):
        auth_logger.info(
            "Auth failure: reason=bad_password email=%s user_id=%s ip=%s",
            mask_email(normalized_email),
            user.id,
            client_ip,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        auth_logger.warning(
            "Auth failure: reason=inactive email=%s user_id=%s ip=%s",
            mask_email(normalized_email),
            user.id,
            client_ip,
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact support.",
        )

    auth_logger.info(
        "Auth success: reason=success email=%s user_id=%s ip=%s",
        mask_email(normalized_email),
        user.id,
        client_ip,
    )

    expires_in_seconds = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    access_token = create_access_token(
        subject=user.id,
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    refresh_token = create_refresh_token(subject=user.id)

    # Set secure HttpOnly cookies
    set_auth_cookies(response, refresh_token)

    user_data = build_user_response(user)
    token_response = TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=expires_in_seconds,
        refresh_token=refresh_token,
        user=user_data,
    )

    return ApiResponse(
        success=True,
        message="Login successful.",
        data=token_response,
    )


@router.post(
    "/refresh",
    response_model=ApiResponse[TokenResponse],
    status_code=status.HTTP_200_OK,
    summary="Rotate Refresh Token",
    description="Rotates the refresh token and returns a fresh access token.",
)
def refresh_token_endpoint(
    request: Request,
    response: Response,
    payload: TokenRefreshRequest | None = None,
    db: Session = Depends(get_db),
):
    # 1. Extract refresh token from cookie or request body
    token: str | None = None
    if payload and payload.refresh_token:
        token = payload.refresh_token
    else:
        token = request.cookies.get(settings.REFRESH_COOKIE_NAME)

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token not found.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 2. Decode and validate
    decoded = decode_refresh_token(token)
    if not decoded:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    jti = decoded.get("jti")
    if jti and is_token_revoked(db, jti):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token has been revoked.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id_str = decoded.get("sub")
    if not user_id_str:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token subject.",
        )

    try:
        user_id = int(user_id_str)
        user = db.query(User).filter(User.id == user_id).first()
    except (ValueError, TypeError):
        user = None

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account does not exist or is disabled.",
        )

    # 3. Revoke old refresh token (Token Rotation!)
    if jti:
        exp_timestamp = decoded.get("exp")
        expires_at = (
            datetime.fromtimestamp(exp_timestamp, tz=UTC).replace(tzinfo=None)
            if exp_timestamp
            else datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        )
        revoke_token(db, jti=jti, user_id=user.id, token_type="refresh", expires_at=expires_at)

    # 4. Issue new access token and new rotated refresh token
    access_token = create_access_token(
        subject=user.id,
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    new_refresh_token = create_refresh_token(subject=user.id)

    set_auth_cookies(response, new_refresh_token)

    user_data = build_user_response(user)
    token_response = TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        refresh_token=new_refresh_token,
        user=user_data,
    )

    return ApiResponse(
        success=True,
        message="Token refreshed successfully.",
        data=token_response,
    )


@router.post(
    "/logout",
    response_model=ApiResponse[dict],
    status_code=status.HTTP_200_OK,
    summary="User Logout",
    description="Revokes current session tokens and clears authentication cookies.",
)
def logout_user(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    # Revoke tokens if provided in header or cookies
    auth_header = request.headers.get("authorization", "")
    token: str | None = None
    if auth_header and auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
    if not token:
        token = request.cookies.get(settings.ACCESS_COOKIE_NAME)

    if token:
        payload = decode_access_token(token)
        if payload and payload.get("jti") and payload.get("sub"):
            try:
                user_id = int(payload["sub"])
                exp = payload.get("exp")
                expires_at = (
                    datetime.fromtimestamp(exp, tz=UTC).replace(tzinfo=None)
                    if exp
                    else datetime.utcnow() + timedelta(hours=1)
                )
                revoke_token(db, jti=payload["jti"], user_id=user_id, token_type="access", expires_at=expires_at)
            except Exception:
                pass

    # Also check if refresh cookie is present and revoke it
    refresh_cookie = request.cookies.get(settings.REFRESH_COOKIE_NAME)
    if refresh_cookie:
        ref_payload = decode_refresh_token(refresh_cookie)
        if ref_payload and ref_payload.get("jti") and ref_payload.get("sub"):
            try:
                user_id = int(ref_payload["sub"])
                exp = ref_payload.get("exp")
                expires_at = (
                    datetime.fromtimestamp(exp, tz=UTC).replace(tzinfo=None)
                    if exp
                    else datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
                )
                revoke_token(db, jti=ref_payload["jti"], user_id=user_id, token_type="refresh", expires_at=expires_at)
            except Exception:
                pass

    clear_auth_cookies(response)
    return ApiResponse(
        success=True,
        message="Logged out successfully.",
        data={"status": "session_terminated", "revoked": True},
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
