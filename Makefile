.PHONY: check test lint format audit build e2e lighthouse dev

PYTHON = backend/.venv/Scripts/python.exe
PYTEST = backend/.venv/Scripts/pytest.exe
RUFF = backend/.venv/Scripts/ruff.exe
MYPY = backend/.venv/Scripts/mypy.exe
BANDIT = backend/.venv/Scripts/bandit.exe
PIPAUDIT = backend/.venv/Scripts/pip-audit.exe

dev:
	@powershell -ExecutionPolicy Bypass -File scripts/dev.ps1 || bash scripts/dev.sh

check: lint typecheck test-cov

lint:
	cd backend && $(RUFF) check app tests
	cd frontend && npm run lint

format:
	cd backend && $(RUFF) format app tests
	cd frontend && npm run format

typecheck:
	cd backend && $(MYPY) --config-file pyproject.toml
	cd frontend && npx tsc --noEmit

test:
	cd backend && $(PYTEST) -v
	cd frontend && npm test

test-cov:
	cd backend && $(PYTEST) --cov=app --cov-branch --cov-report=term-missing
	cd frontend && npm run test:cov

audit:
	cd backend && $(BANDIT) -r app -c pyproject.toml
	cd backend && $(PIPAUDIT)
	cd frontend && npm audit --omit=dev

build:
	cd frontend && npm run build

e2e:
	cd frontend && npx playwright test
