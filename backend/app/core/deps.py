from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from ..core.config import settings
from ..core.database import get_db
from ..core.security import decode_access_token, is_token_revoked
from ..models.user import User

http_bearer = HTTPBearer(auto_error=False)


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(http_bearer),
    db: Session = Depends(get_db),
) -> User:
    """
    Validate the incoming Bearer token or HttpOnly cookie and retrieve the authenticated active user.
    Enforces user isolation, token revocation checks, and CSRF protection on cookie-authenticated requests.
    """
    token: str | None = None
    is_cookie_auth = False

    if credentials and credentials.credentials:
        token = credentials.credentials
    else:
        # Check secure cookie fallback
        cookie_token = request.cookies.get(settings.ACCESS_COOKIE_NAME) or request.cookies.get("access_token")
        if cookie_token:
            token = cookie_token
            is_cookie_auth = True

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # CSRF mitigation for cookie-authenticated mutating requests (double-submit cookie verification)
    if is_cookie_auth and request.method not in ("GET", "HEAD", "OPTIONS"):
        csrf_cookie = request.cookies.get("pavitraair_csrf")
        csrf_header = request.headers.get("x-csrf-token") or request.headers.get("x-pavitra-csrf")
        if csrf_cookie and csrf_header:
            if csrf_cookie != csrf_header:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="CSRF validation failed: per-session double-submit token mismatch.",
                )
        elif not request.headers.get("x-requested-with") and not csrf_header:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="CSRF validation failed: missing custom request header or CSRF token for cookie-authenticated session.",
            )

    payload = decode_access_token(token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Check JTI revocation blocklist
    jti = payload.get("jti")
    if jti and is_token_revoked(db, jti):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id_str = payload.get("sub")
    if not user_id_str:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token subject missing.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        user_id = int(user_id_str)
        user = db.query(User).filter(User.id == user_id).first()
    except (ValueError, TypeError):
        user = None

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User associated with token does not exist.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is disabled.",
        )

    return user
