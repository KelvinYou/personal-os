#!/usr/bin/env python3
# flow: flows
"""Print the workflow registry (config/workflows.toml) and its drift.

Answers "what runs, how does it start, which skill owns it" in one table,
then lists every mismatch with the repo (missing skills/targets, broken
.claude/skills links, unregistered hooks) and with this machine's launchd
jobs. Standard library only, like scripts/doctor.py.

Usage: workflows.py [--area life|dev] [--trigger manual|hook|schedule]
Exit code 1 only when the registry has errors.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT / "scripts"))

from lib.flows import load_registry, validate, validate_schedules  # noqa: E402

LAUNCH_AGENTS = Path.home() / "Library" / "LaunchAgents"


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--area", choices=("life", "dev"))
    parser.add_argument("--trigger", choices=("manual", "hook", "schedule"))
    args = parser.parse_args(argv)

    workflows, problems = load_registry(PROJECT_ROOT)
    problems += validate(PROJECT_ROOT, workflows)
    problems += validate_schedules(workflows, LAUNCH_AGENTS)

    shown = [
        w for w in workflows
        if (not args.area or w.area == args.area) and (not args.trigger or w.trigger == args.trigger)
    ]
    print("| id | area | trigger | skill | runs |")
    print("|---|---|---|---|---|")
    for w in shown:
        if w.trigger == "hook":
            runs = f"{w.event}: " + ", ".join(w.scripts)
        elif w.trigger == "schedule":
            runs = f"{w.launchd} ({w.schedule or 'schedule not described'})"
        else:
            runs = ", ".join(f"make {t}" for t in w.make) or "-"
        print(f"| {w.id} | {w.area} | {w.trigger} | {w.skill or '-'} | {runs} |")
    print(f"\n{len(shown)} of {len(workflows)} workflows")

    if not problems:
        print("[Status: OK] registry matches skills, Makefile, hooks and launchd")
        return 0
    for p in problems:
        level = "Critical" if p.level == "error" else "Warning"
        print(f"[Status: {level}] {p.message}")
    return 1 if any(p.level == "error" for p in problems) else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
