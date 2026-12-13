#!/usr/bin/env python3
"""
PavitraAir Development Database Reset Script.
Backs up existing dev database, applies alembic migrations, and seeds a verified demo user.

Usage:
    python scripts/reset_dev_db.py [--no-seed]
"""

import argparse
import datetime
import shutil
import subprocess
import sys
from pathlib import Path

# Add backend directory to path so app modules can be imported
REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = REPO_ROOT / "backend"
sys.path.insert(0, str(BACKEND_DIR))


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Reset development SQLite database cleanly."
    )
    parser.add_argument(
        "--no-seed", action="store_true", help="Skip creating demo development user"
    )
    args = parser.parse_args()

    data_dir = BACKEND_DIR / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    db_file = data_dir / "pavitraair.db"

    # 1. Backup existing database if present
    if db_file.exists():
        timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_file = data_dir / f"pavitraair.db.bak_{timestamp}"
        try:
            shutil.copy2(db_file, backup_file)
            print(f"[INFO] Backed up existing database to: {backup_file.name}")
            db_file.unlink()
            print("[INFO] Removed old database file for clean re-initialization.")
        except OSError as err:
            print(f"[WARNING] Failed to backup/remove old database: {err}")

    # 2. Run Alembic migrations
    print("[INFO] Running Alembic migrations to upgrade schema to head...")
    python_exe = sys.executable
    result = subprocess.run(
        [
            python_exe,
            "-m",
            "alembic",
            "-c",
            str(BACKEND_DIR / "alembic.ini"),
            "upgrade",
            "head",
        ],
        cwd=str(BACKEND_DIR),
        capture_output=True,
        text=True,
        check=False,
    )

    if result.returncode != 0:
        print(f"[ERROR] Alembic migration failed:\n{result.stderr}")
        # Fallback to SQLAlchemy create_all if alembic is uninitialized
        print(
            "[INFO] Attempting fallback initialization with Base.metadata.create_all..."
        )
        try:
            from app.core.database import Base, engine

            Base.metadata.create_all(bind=engine)
            print("[SUCCESS] Tables created via SQLAlchemy Base metadata fallback.")
        except Exception as fallback_err:  # noqa: BLE001
            print(f"[ERROR] Fallback schema creation failed: {fallback_err}")
            sys.exit(1)
    else:
        print("[SUCCESS] Database schema successfully upgraded to head.")

    # 3. Seed demo development user
    if not args.no_seed:
        try:
            from app.core.database import SessionLocal
            from app.core.security import hash_password
            from app.models.user import User, UserProfile

            with SessionLocal() as db:
                demo_email = "aarav.sharma@example.com"
                existing = db.query(User).filter(User.email == demo_email).first()
                if not existing:
                    user = User(
                        email=demo_email,
                        full_name="Aarav Sharma",
                        password_hash=hash_password("SecurePassword123!"),
                        is_active=True,
                    )
                    db.add(user)
                    db.flush()

                    profile = UserProfile(
                        user_id=user.id,
                        city="Ahmedabad",
                        state="Gujarat",
                        country="India",
                        latitude=23.0225,
                        longitude=72.5714,
                        household_size=4,
                        onboarding_completed=True,
                    )
                    db.add(profile)
                    db.commit()
                    print(
                        f"[SUCCESS] Seeded demo user: {demo_email} (password: SecurePassword123!)"
                    )
                else:
                    print(f"[INFO] Demo user {demo_email} already exists.")
        except Exception as seed_err:  # noqa: BLE001
            print(f"[WARNING] Could not seed demo user: {seed_err}")

    print("\n[COMPLETE] Development database is ready.")


if __name__ == "__main__":
    main()
