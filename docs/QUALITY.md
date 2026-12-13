# Quality & Verification Matrix

PavitraAir enforces automated static analysis, security checks, unit/integration coverage gates, bundle budgets, file-size limits, and browser end-to-end tests in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml).

---

## 1. Automated Quality Checks & Commands

| Area | Check | Command | Gate / Target |
| :--- | :--- | :--- | :--- |
| Backend Lint & Format | Ruff lint & formatting | `cd backend && ruff check app tests && ruff format --check app tests` | 0 errors |
| Backend Types | Mypy static type check | `cd backend && mypy app` | 0 errors |
| Backend Security | Bandit static analysis | `cd backend && bandit -r app -ll` | 0 High/Medium issues |
| Dependency Audit | Python CVE scan | `cd backend && pip-audit` | 0 known vulnerabilities |
| Backend Tests | Pytest suite + branch/line cov | `cd backend && pytest --cov=app --cov-report=term-missing --cov-fail-under=90 -q` | All pass, coverage $\ge 90\%$ |
| Frontend Lint & Types | ESLint + strict `tsc` | `cd frontend && npm run lint && npx tsc --noEmit` | 0 errors |
| Frontend Tests | Vitest + Axe unit/component suite | `cd frontend && npx vitest run --coverage` | All pass, coverage $\ge 85\%$ |
| Production Bundle | Vite build + entry JS gzip budget | `cd frontend && npm run build && cd .. && node scripts/check-bundle.mjs` | Entry JS $\le 90\,\text{kB}$ gzip |
| Modularity Caps | Source line-count checks | `python scripts/check-file-sizes.py` | Python $\le 400$, UI $\le 300$, TS $\le 400$ |
| End-to-End & A11y | Playwright Chromium + Mobile Chrome | `cd frontend && npx playwright test` | All pass, 0 Axe violations |
| Documentation Links | Relative markdown link & image check | `python scripts/check-links.py` | 0 broken relative links |

---

## 2. Architecture & Security Properties Verified by Tests

- **In-Memory JWT + Rotating Refresh Cookie**: Verified in [0001-cookie-refresh-auth.md](adr/0001-cookie-refresh-auth.md) and [`test_security.py`](../backend/tests/api/test_security.py); access tokens stay in JS memory only, while refresh cookies use `HttpOnly; SameSite=Lax`.
- **Dual-Path Reliability**: Every Gemini call is bounded by `AI_REQUEST_TIMEOUT_SECONDS` (default 15 s) with automatic deterministic fallback ([0002-deterministic-fallbacks.md](adr/0002-deterministic-fallbacks.md)).
- **Tenant Isolation**: User-scoped tables cascade on `users.id` and restrict queries to `current_user.id`, verified in `backend/tests/api/test_tenant_isolation.py`.
- **WCAG 2.1 AA Accessibility**: Skip link (`#main-content`), dynamic `html[lang]` sync across `en`/`hi`/`gu`, accessible chart data tables, and `prefers-reduced-motion` support.

---

## 3. Latest Measured Release Verification (`1.0.0`)

Values recorded from direct tool executions on branch `release/final-clean`:

- **Ruff (`check` + `format --check`)**: `0` errors (`143` files formatted)
- **Mypy (`app`)**: `0` issues across `95` source files
- **Bandit (`-r app -ll`)**: `0` High/Medium issues (`11,125` lines scanned)
- **`pip-audit`**: `No known vulnerabilities found`
- **Pytest**: `223 passed` (`Total coverage: 90.01%`, gate $\ge 90\%$)
- **ESLint (`src`)**: `0` errors (`42` `@typescript-eslint/no-explicit-any` warnings in test mocks)
- **TypeScript (`tsc --noEmit`)**: `0` errors
- **Vitest + Coverage**: `24` test files / `140` tests passed (`86.53%` Lines, `84.69%` Statements, `82.02%` Functions, `78.16%` Branches)
- **Production Bundle (`check-bundle.mjs`)**: Initial JS entry `205.46 kB` raw / `65.68 kB` gzip (`<= 90.00 kB` budget)
- **File Size Audit (`check-file-sizes.py`)**: `194` source files checked, `0` violations
- **Playwright E2E (`chromium` & `Mobile Chrome`)**: `20 passed` (includes Axe full-page accessibility audits)
- **Documentation Links (`check-links.py`)**: `0` broken relative links across `18` Markdown files
- **Docker Compose**: `docker-compose.yml` validated as valid YAML (`docker` CLI unavailable in local environment for image build)
