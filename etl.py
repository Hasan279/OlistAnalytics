#!/usr/bin/env python3
"""Run the Olist raw-to-processed analytics pipeline and publish dashboard data."""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROCESSED_DATA = ROOT / "data" / "processed" / "dashboard.json"
PUBLIC_DATA = ROOT / "public" / "data" / "dashboard.json"


def run(script: str) -> None:
    subprocess.run(
        [sys.executable, str(ROOT / "scripts" / script)],
        cwd=ROOT,
        check=True,
    )


def publish() -> None:
    if not PROCESSED_DATA.exists():
        raise SystemExit(f"Missing processed artifact: {PROCESSED_DATA.relative_to(ROOT)}")
    PUBLIC_DATA.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(PROCESSED_DATA, PUBLIC_DATA)
    print(f"Published {PUBLIC_DATA.relative_to(ROOT)}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--ml-only",
        action="store_true",
        help="Retrain models from raw data without rebuilding descriptive aggregates.",
    )
    args = parser.parse_args()

    if not args.ml_only:
        run("build_dashboard_data.py")
    run("train_ml_models.py")
    publish()


if __name__ == "__main__":
    main()
