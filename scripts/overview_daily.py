#!/usr/bin/env python3
"""Read-only daily observations and decision summaries for the local dashboard."""

import argparse
import json
from datetime import datetime, timedelta

import yaml

from lib.clock import user_timezone
from lib.daily_log import iter_all
from lib.pos_mcp import PersonalOS
from lib.schema import DailyLog


def observation(log: DailyLog) -> dict:
    durations = [activity.duration_min for activity in log.activities if activity.duration_min is not None]
    return {
        "date": log.date,
        "sleep_hours": log.sleep.duration,
        "sleep_stages": log.sleep.model_dump(include={"deep_min", "light_min", "rem_min", "awake_min"}),
        "hrv": log.readiness.hrv,
        "resting_hr": log.readiness.rhr,
        "training_load": log.training.today_load,
        "activity_minutes": round(sum(durations), 2) if durations else None,
        "activities": [
            activity.model_dump(include={"type", "name", "duration_min", "distance_km", "avg_hr"})
            for activity in log.activities
        ],
        "deep_work_hours": log.deep_work_hours,
        "energy": log.energy_level,
        "mental_load": log.mental_load,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--days", type=int, help="Calendar days to include, counting today")
    args = parser.parse_args()
    if args.days is not None and args.days < 1:
        parser.error("--days must be positive")

    personal = PersonalOS()
    today = datetime.now(user_timezone(personal.root / "config" / "settings.yaml")).date()
    logs = [log for log in iter_all(personal.daily_dir) if log.date <= today]
    if args.days is None:
        logs = logs[-14:]
    else:
        start = today - timedelta(days=args.days - 1)
        logs = [log for log in logs if log.date >= start]
    observations = [observation(log) for log in logs]
    try:
        decisions = personal.list_decisions()
    except (OSError, ValueError, yaml.YAMLError):
        decisions = None
    print(json.dumps({"today": today, "observations": observations, "decisions": decisions}, default=str, allow_nan=False))


if __name__ == "__main__":
    main()
