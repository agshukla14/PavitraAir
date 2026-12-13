from datetime import UTC, datetime

from sqlalchemy import Column, DateTime, ForeignKey, Index, Integer, String
from sqlalchemy.orm import relationship

from ..core.database import Base


class RevokedToken(Base):
    """
    Persisted record of revoked JSON Web Tokens (JTI blocklist).
    Allows immediate revocation of compromised or logged-out access and refresh tokens.
    """

    __tablename__ = "revoked_tokens"

    id = Column(Integer, primary_key=True, index=True)
    jti = Column(String(64), unique=True, index=True, nullable=False)
    token_type = Column(String(20), nullable=False, default="access")  # 'access' or 'refresh'
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    revoked_at = Column(DateTime, default=lambda: datetime.now(UTC), nullable=False)
    expires_at = Column(DateTime, nullable=False, index=True)

    user = relationship("User", backref="revoked_tokens")

    __table_args__ = (Index("ix_revoked_tokens_jti_type", "jti", "token_type"),)

    def __repr__(self) -> str:
        return f"<RevokedToken(id={self.id}, jti={self.jti}, user_id={self.user_id}, type={self.token_type})>"
