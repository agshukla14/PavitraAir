# ADR 0001: Rotating HttpOnly Refresh Tokens with In-Database Blocklist

## Status
Accepted

## Context
Single-page applications (SPAs) frequently store JWT access and refresh tokens in browser `localStorage` or `sessionStorage`. This pattern is highly susceptible to Cross-Site Scripting (XSS) attacks: any third-party dependency compromise can exfiltrate tokens, granting long-term access to the user's account and personal environmental profile.

Conversely, relying purely on cookies without CSRF protections exposes mutation endpoints to Cross-Site Request Forgery (CSRF).

## Decision
We implemented a hybrid, defense-in-depth authentication architecture:
1. **Short-Lived Access Tokens**:
   - Lifetime: 30 minutes.
   - Storage: Kept strictly in frontend memory (`AuthContext`). Access tokens are sent via standard `Authorization: Bearer <token>` HTTP headers.
2. **Rotating Refresh Tokens in Cookies**:
   - Lifetime: 7 days.
   - Storage: Set as `HttpOnly; SameSite=Lax; Path=/api/auth` cookie. JavaScript has zero access to this cookie.
   - Rotation: Whenever `/api/auth/refresh` is invoked, the presented refresh token is immediately invalidated in the database blocklist (`revoked_tokens` table), and a cryptographically unique new refresh token is issued.
3. **In-Database Revocation Blocklist**:
   - The `RevokedToken` SQLAlchemy model tracks revoked token hashes (`jti` or signature hash) and their expiry time.
   - Blacklist checks occur on both `/api/auth/refresh` and token validation flows.
4. **CSRF Mitigation**:
   - Mutation requests authenticated via cookies require the custom `X-Requested-With: XMLHttpRequest` header. Modern browsers block cross-origin requests from setting custom headers without explicit CORS pre-flight authorization.

## Consequences
### Positive
- XSS attacks cannot steal long-lived refresh tokens because JavaScript cannot access `HttpOnly` cookies.
- Refresh token reuse is detected and neutralized via immediate rotation and database revocation.
- Logged-out tokens are immediately invalid across all instances.
- Seamless user experience: transparent silent refresh keeps users logged in without credential re-entry.

### Negative / Trade-offs
- Requires server-side database lookups on token refresh (mitigated by indexing `expires_at` and `token_hash`).
- Development and test environments must ensure cookie attributes (`SameSite=Lax`, `Secure` in production) align with cross-origin setups.
