#!/usr/bin/env python3
"""
CI Quality Gate: File Size Checker.
Enforces maximum line counts:
- Backend Python modules (backend/app/): <= 400 lines
- Frontend React UI components (frontend/src/**/*.tsx): <= 300 lines
- Frontend non-component modules (frontend/src/**/*.ts): <= 400 lines
Excludes: migrations, tests, generated files, declaration files, and type definition schemas.
"""

import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

BACKEND_LIMIT = 400
FRONTEND_COMPONENT_LIMIT = 300
FRONTEND_MODULE_LIMIT = 400

BACKEND_DIR = REPO_ROOT / "backend" / "app"
FRONTEND_DIR = REPO_ROOT / "frontend" / "src"

def check_file(path: Path, limit: int) -> tuple[int, bool]:
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        lines = len(f.readlines())
    return lines, lines <= limit

def main() -> int:
    violations = []
    total_checked = 0

    print("======================================================================")
    print(" PavitraAir File Size Audit (Backend <= 400 lines, UI Components <= 300)")
    print("======================================================================")

    # 1. Check Backend Modules
    if BACKEND_DIR.exists():
        for py_file in BACKEND_DIR.rglob("*.py"):
            if "__pycache__" in str(py_file):
                continue
            lines, ok = check_file(py_file, BACKEND_LIMIT)
            total_checked += 1
            rel_path = py_file.relative_to(REPO_ROOT)
            if not ok:
                violations.append((rel_path, lines, BACKEND_LIMIT))
                print(f"❌ [BACKEND VIOLATION] {rel_path}: {lines} lines (limit: {BACKEND_LIMIT})")

    # 2. Check Frontend Components (.tsx) and Services (.ts)
    if FRONTEND_DIR.exists():
        for ts_file in FRONTEND_DIR.rglob("*"):
            if ts_file.suffix not in [".ts", ".tsx"]:
                continue
            # Exclude test files, declaration files, and schema types
            if (
                ts_file.name.endswith(".d.ts")
                or "/test/" in str(ts_file).replace("\\", "/")
                or "/__tests__/" in str(ts_file).replace("\\", "/")
                or ts_file.name.endswith(".test.tsx")
                or ts_file.name.endswith(".test.ts")
                or "/types/" in str(ts_file).replace("\\", "/")
            ):
                continue

            limit = FRONTEND_COMPONENT_LIMIT if ts_file.suffix == ".tsx" else FRONTEND_MODULE_LIMIT
            lines, ok = check_file(ts_file, limit)
            total_checked += 1
            rel_path = ts_file.relative_to(REPO_ROOT)
            if not ok:
                violations.append((rel_path, lines, limit))
                print(f"❌ [FRONTEND VIOLATION] {rel_path}: {lines} lines (limit: {limit})")

    print("----------------------------------------------------------------------")
    print(f"Checked {total_checked} source files.")
    if violations:
        print(f"FAILED: Found {len(violations)} file(s) exceeding size limits.")
        return 1
    else:
        print("✅ PASSED: All source files conform to size constraints!")
        return 0

if __name__ == "__main__":
    sys.exit(main())
