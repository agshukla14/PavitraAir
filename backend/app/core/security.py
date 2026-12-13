import logging
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any, Literal, cast

import bcrypt
import jwt
from fastapi import Response
from sqlalchemy.orm import Session

from .config import settings

logger = logging.getLogger("pavitraair.auth")


def mask_email(email: str) -> str:
    """
    Mask email for privacy in logs without leaking user identity, e.g. ab***@domain.com.
    """
    if "@" not in email:
        return "***"
    local, domain = email.split("@", 1)
    if len(local) <= 2:
        masked_local = (local[0] + "*") if local else "*"
    else:
        masked_local = local[:2] + "***"
    return f"{masked_local}@{domain}"


def hash_password(password: str) -> str:
    """
    Hash a plaintext password using bcrypt with a generated salt.
    """
    salt = bcrypt.gensalt(rounds=12)
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verify_password(
    plain_password: str,
    hashed_password: str,
    user_id: int | str | None = None,
) -> bool:
    """
    Verify a plaintext password against a stored bcrypt hash.
    Catches ValueError, TypeError, and generic exceptions from malformed hashes.
    Logs warning with user_id and returns False without leaking secrets.
    """
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except (ValueError, TypeError, Exception) as exc:
        logger.warning(
            "Password verification failed for user_id=%s: invalid hash format or error (%s)",
            user_id,
            type(exc).__name__,
        )
        return False


def create_access_token(
    subject: str | Any,
    expires_delta: timedelta | None = None,
    jti: str | None = None,
) -> str:
    """
    Create a signed JWT access token with an expiration timestamp and unique JTI.
    """
    now = datetime.now(UTC)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    token_jti = jti or uuid.uuid4().hex
    payload = {
        "sub": str(subject),
        "jti": token_jti,
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    encoded_jwt = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


def create_refresh_token(
    subject: str | Any,
    expires_delta: timedelta | None = None,
    jti: str | None = None,
) -> str:
    """
    Create a signed JWT refresh token with extended expiration and unique JTI.
    """
    now = datetime.now(UTC)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)

    token_jti = jti or uuid.uuid4().hex
    payload = {
        "sub": str(subject),
        "jti": token_jti,
        "type": "refresh",
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    encoded_jwt = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> dict | None:
    """
    Decode and validate a JWT access token.
    Returns payload dict if valid, None if expired, invalid, or wrong token type.
    """
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        token_type = payload.get("type")
        if token_type is not None and token_type != "access":
            return None
        return payload
    except jwt.PyJWTError:
        return None


def decode_refresh_token(token: str) -> dict | None:
    """
    Decode and validate a JWT refresh token.
    Returns payload dict if valid, None if expired, invalid, or wrong token type.
    """
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            return None
        return payload
    except jwt.PyJWTError:
        return None


def is_token_revoked(db: Session, jti: str) -> bool:
    """
    Checks if a JTI has been revoked in the revoked_tokens blocklist.
    """
    if not jti:
        return False
    from ..models.security import RevokedToken

    return db.query(RevokedToken).filter(RevokedToken.jti == jti).first() is not None


def revoke_token(
    db: Session,
    jti: str,
    user_id: int,
    token_type: str = "access",
    expires_at: datetime | None = None,
) -> None:
    """
    Records a revoked token JTI into the revoked_tokens table.
    """
    from ..models.security import RevokedToken

    if not expires_at:
        expires_at = datetime.now(UTC) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)

    revoked = RevokedToken(
        jti=jti,
        token_type=token_type,
        user_id=user_id,
        expires_at=expires_at,
    )
    db.add(revoked)
    db.commit()


def set_auth_cookies(response: Response, refresh_token: str) -> None:
    """Sets secure HttpOnly cookie for rotating refresh token and double-submit CSRF cookie."""
    samesite_val = cast(Literal["lax", "strict", "none"], settings.COOKIE_SAMESITE)
    response.set_cookie(
        key=settings.REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=samesite_val,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/api/auth",
    )
    csrf_token = secrets.token_urlsafe(32)
    response.set_cookie(
        key="pavitraair_csrf",
        value=csrf_token,
        httponly=False,
        secure=settings.COOKIE_SECURE,
        samesite=samesite_val,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/",
    )


def clear_auth_cookies(response: Response) -> None:
    """Clears all authentication and CSRF cookies."""
    response.delete_cookie(key=settings.ACCESS_COOKIE_NAME, path="/")
    response.delete_cookie(key=settings.REFRESH_COOKIE_NAME, path="/api/auth")
    response.delete_cookie(key="pavitraair_csrf", path="/")
