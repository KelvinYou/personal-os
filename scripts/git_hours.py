#!/usr/bin/env python3
"""Keep personal commits and pushes out of working hours, for any repo, from one place.

Hours and days off live in private data/config/git_hours.yaml; the timezone comes from
data/config/settings.yaml. Commit dates are never changed: during working hours the
hook stops the commit or push so it can be made later, at its real time.

    git_hours.py check                 exit 1 during working hours (what the hooks run)
    git_hours.py install <repo> ...    add the check to pre-commit and pre-push, keeping existing hooks
    git_hours.py off [YYYY-MM-DD ...]  record leave or a public holiday (default: today)
"""
from __future__ import annotations

import argparse
import shlex
import subprocess
import sys
from datetime import date, datetime, time
from pathlib import Path
from zoneinfo import ZoneInfo

import yaml

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "data" / "config" / "git_hours.yaml"
SETTINGS = ROOT / "data" / "config" / "settings.yaml"
MARK = "# personal-os git_hours"


def load(path: Path = CONFIG) -> dict:
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def blocked(now: datetime, cfg: dict) -> bool:
    """True inside working hours: start is included, end is not."""
    if now.isoweekday() not in cfg["workdays"] or now.date().isoformat() in {str(d) for d in cfg.get("days_off") or []}:
        return False
    return time.fromisoformat(cfg["start"]) <= now.time() < time.fromisoformat(cfg["end"])


def install(repo: Path) -> None:
    hooks = Path(subprocess.run(["git", "-C", str(repo), "rev-parse", "--path-format=absolute", "--git-path", "hooks"],
                                capture_output=True, text=True, check=True).stdout.strip())
    hooks.mkdir(exist_ok=True)
    command = f"{shlex.quote(str(ROOT / '.venv/bin/python3'))} {shlex.quote(str(Path(__file__).resolve()))} check || exit 1"
    for name in ("pre-commit", "pre-push"):
        hook = hooks / name
        text = hook.read_text(encoding="utf-8") if hook.exists() else "#!/bin/sh\n"
        if MARK not in text:
            # Right after the shebang, so an early exit in an existing hook cannot skip it.
            shebang, _, rest = text.partition("\n")
            if not shebang.startswith("#!") or not shebang.rstrip().endswith("sh"):
                raise SystemExit(f"{hook}: not a shell hook, add the check by hand")
            hook.write_text(f"{shebang}\n{MARK}\n{command}\n{rest}", encoding="utf-8")
        hook.chmod(0o755)
        print(f"[Status: OK] {hook}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("check")
    sub.add_parser("install").add_argument("repos", nargs="+", type=Path)
    sub.add_parser("off").add_argument("dates", nargs="*", type=date.fromisoformat)
    args = parser.parse_args()
    if args.command == "install":
        for repo in args.repos:
            install(repo)
        return 0
    now = datetime.now(ZoneInfo(yaml.safe_load(SETTINGS.read_text(encoding="utf-8"))["timezone"]))
    cfg = load()
    if args.command == "off":
        days = {str(d) for d in cfg.get("days_off") or []} | {d.isoformat() for d in args.dates or [now.date()]}
        cfg["days_off"] = sorted(days)
        CONFIG.write_text(yaml.safe_dump(cfg, sort_keys=False), encoding="utf-8")
        print("days off:", ", ".join(cfg["days_off"]))
        return 0
    if blocked(now, cfg):
        print(f"Blocked: working hours ({cfg['start']}-{cfg['end']}). Commit or push after {cfg['end']}. "
              "On leave or a public holiday, the owner runs: make day-off", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
