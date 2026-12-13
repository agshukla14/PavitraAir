## Summary

<!-- Describe what this PR changes and why. -->

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Refactor / cleanup
- [ ] Documentation update
- [ ] CI / tooling change

## Verification

- [ ] Backend checks pass (`ruff check`, `ruff format --check`, `mypy app`, `pytest --cov=app --cov-fail-under=90`)
- [ ] Frontend checks pass (`npm run lint`, `npx tsc --noEmit`, `npx vitest run --coverage`, `npm run build`)
- [ ] File size and bundle checks pass (`python scripts/check-file-sizes.py`, `node scripts/check-bundle.mjs`)
- [ ] Documentation links verified (`python scripts/check-links.py`)

## Checklist

- [ ] No secrets, `.env` files, or local `*.db` files are included
- [ ] Documentation and i18n keys (`en`, `hi`, `gu`) are updated if user-facing behavior changed
