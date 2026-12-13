# Contributing to PavitraAir

Contributions are welcome! Follow these guidelines to keep code quality, security, and accessibility checks passing.

## Prerequisites & Setup

- **Python 3.11+** and **Node.js 20+**
- **Backend**:
  ```bash
  cd backend
  python -m venv .venv
  source .venv/bin/activate  # Windows: .venv\Scripts\activate
  pip install -r requirements.txt -r requirements-dev.txt
  cp .env.example .env && alembic upgrade head
  ```
- **Frontend**:
  ```bash
  cd frontend
  npm ci
  cp .env.example .env
  ```

## Engineering Rules

1. **No Secrets**: Never commit `.env`, `*.db`, or API keys; update `.env.example` for new config keys.
2. **Tenant Isolation**: Filter all user-scoped queries by `user_id == current_user.id` and omit emails or exact coordinates from public/AI contexts.
3. **Dual-Path Reliability**: Every AI feature must preserve deterministic offline/timeout fallbacks.
4. **Trilingual Parity**: Keep `frontend/src/i18n/locales/{en,hi,gu}.json` key-synchronized.

## Verification Before PR

```bash
# Backend
cd backend
ruff check app tests && ruff format --check app tests && mypy app
pytest --cov=app --cov-fail-under=90 -q

# Frontend & Repo
cd frontend
npm run lint && npx tsc --noEmit && npx vitest run --coverage && npm run build
cd .. && node scripts/check-bundle.mjs && python scripts/check-file-sizes.py && python scripts/check-links.py
```

## Commit Style

Use Conventional Commits: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`.
