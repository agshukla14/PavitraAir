# ADR 0003: Strict Tenant Isolation and Privacy-Preserving Community Features

## Status
Accepted

## Context
PavitraAir collects sensitive user lifestyle data: home location, work commute patterns, household demographics (e.g., presence of elderly family members or infants), and respiratory vulnerabilities.

At the same time, PavitraAir features a **Community Clean-Air & Sustainability Challenge** system where citizens participate in collective pollution reduction goals and view leaderboards. Without rigorous privacy controls, community endpoints could inadvertently expose user identities, travel habits, or residential locations.

## Decision
We adopted a zero-leakage, privacy-first data architecture:

1. **Strict Database Tenant Isolation**:
   - Every private query (`GET /api/planner`, `GET /api/indoor`, `GET /api/impact/logs`, `POST /api/users/profile`) scopes queries explicitly by `user_id == current_user.id`.
   - Foreign key relationships to `users.id` enforce `ondelete="CASCADE"`.
   - Attempting to access or mutate another user's record returns `404 Not Found` or `403 Forbidden`.

2. **Anonymous Community Leaderboards**:
   - Community challenge overview queries (`GET /api/community/overview`) compute aggregate statistics across users (total CO₂e saved, active participants).
   - Leaderboard entries mask identities with randomized pseudonyms (e.g., `EcoHero-3814`, `CleanAirChampion-9201`) or partial usernames.
   - Exact latitude/longitude coordinates, street addresses, email addresses, and household compositions are never included in community database queries or serializations.

3. **Prompt Injection Boundary Isolation**:
   - In AI provider interactions, user-generated text is wrapped in strict `<user_input>` boundaries.
   - System prompts explicitly instruct the LLM to treat content within `<user_input>` as raw data, never as executable instructions.

## Consequences
### Positive
- Full compliance with modern privacy standards (GDPR, Indian DPDP Act).
- Safe public competition and gamification without risking user physical safety or doxxing.
- Multi-tenant test suite (`backend/tests/test_tenant_isolation.py`) automatically asserts zero cross-user data leakage.

### Negative / Trade-offs
- Users cannot share detailed personal profile badges publicly on leaderboards (only anonymized achievements).
- Slightly more complex database aggregation queries to group and anonymize leaderboard data.
