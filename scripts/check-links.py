#!/usr/bin/env python3
"""Verify that all relative Markdown links and image paths resolve to existing files."""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent
FENCE_RE = re.compile(r"```.*?```", re.DOTALL)
LINK_RE = re.compile(r"!?\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
SKIP_PREFIXES = ("http://", "https://", "mailto:", "tel:", "data:", "#")


def tracked_markdown_files() -> list[Path]:
    out = subprocess.check_output(["git", "ls-files", "*.md"], cwd=ROOT, text=True)
    return [ROOT / line.strip() for line in out.splitlines() if line.strip()]


def check_file(md_path: Path) -> list[str]:
    text = FENCE_RE.sub("", md_path.read_text(encoding="utf-8"))
    errors: list[str] = []
    for raw_target in LINK_RE.findall(text):
        target = raw_target.strip("<>")
        if not target or target.startswith(SKIP_PREFIXES):
            continue
        rel_part = unquote(target.split("#", 1)[0])
        if not rel_part:
            continue
        resolved = (ROOT / rel_part.lstrip("/")) if rel_part.startswith("/") else (md_path.parent / rel_part)
        if not resolved.resolve().exists():
            errors.append(f"{md_path.relative_to(ROOT)}: broken link '{raw_target}'")
    return errors


def main() -> int:
    files = tracked_markdown_files()
    all_errors: list[str] = []
    for md in files:
        all_errors.extend(check_file(md))
    if all_errors:
        print("FAILED: Broken relative Markdown links detected:")
        for err in all_errors:
            print(f"  - {err}")
        return 1
    print(f"PASSED: Verified relative links across {len(files)} Markdown files.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
