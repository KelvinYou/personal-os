#!/usr/bin/env python3
# flow: eval
"""AI delivery ledger for one week: commits, AI-assisted share, reverts, fix share,
commit size and Claude Code token use, against the trailing weeks. Read-only."""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from datetime import date, datetime, time, timedelta, tzinfo
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from lib.delivery import GIT_FORMAT, WeekStats, markdown, parse_git_log, summarise, token_usage  # noqa: E402

HEADING = "## 4.7 AI delivery ledger (outcomes, not feel)"


def git_log(root: Path, start: datetime, end: datetime) -> str:
    return subprocess.run(
        ["git", "log", "--no-merges", "--numstat", f"--format={GIT_FORMAT}",
         f"--since={start.isoformat()}", f"--until={end.isoformat()}"],
        cwd=root, capture_output=True, text=True, check=True).stdout


def transcripts(root: Path, since: datetime) -> list[Path] | None:
    """Main and subagent transcripts for this repo touched since `since`; None if absent."""
    from lib.transcript import transcript_dir
    d = transcript_dir(root)
    if not d.is_dir():
        return None
    floor = since.timestamp()
    return [p for p in d.rglob("*.jsonl") if p.stat().st_mtime >= floor]


def week_stats(root: Path, monday: date, tz: tzinfo, paths: list[Path] | None) -> WeekStats:
    start = datetime.combine(monday, time(0), tz)
    end = start + timedelta(days=7)
    stats = summarise(parse_git_log(git_log(root, start, end)))
    if paths is not None:
        stats.output_tokens, stats.input_tokens, stats.sessions = token_usage(paths, start, end)
    return stats


def ledger(root: Path, monday: date, tz: tzinfo, baseline_weeks: int) -> tuple[WeekStats, list[WeekStats]]:
    first = datetime.combine(monday - timedelta(weeks=baseline_weeks), time(0), tz)
    paths = transcripts(root, first)
    week = week_stats(root, monday, tz, paths)
    baseline = [week_stats(root, monday - timedelta(weeks=i), tz, paths)
                for i in range(1, baseline_weeks + 1)]
    return week, baseline


def section(monday: date, tz: tzinfo, baseline_weeks: int = 4) -> list[str]:
    """Weekly-report section; never raises, so it cannot block `make weekly`."""
    try:
        week, baseline = ledger(ROOT, monday, tz, baseline_weeks)
    except (OSError, subprocess.CalledProcessError, ValueError) as exc:
        return [HEADING, "", f"- [Status: Warning] Ledger unavailable ({exc}); run make delivery.", ""]
    return markdown(week, baseline, HEADING)


def main() -> int:
    from lib.clock import today_kl, user_timezone
    from lib.daily_log import week_bounds
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", help="Any day in the target week (YYYY-MM-DD); defaults to today")
    parser.add_argument("--weeks", type=int, default=4, help="Trailing baseline weeks (default 4)")
    parser.add_argument("--json", action="store_true", help="Machine-readable output")
    args = parser.parse_args()
    tz = user_timezone()
    monday = week_bounds(date.fromisoformat(args.date) if args.date else today_kl())
    week, baseline = ledger(ROOT, monday, tz, args.weeks)
    if args.json:
        print(json.dumps({"monday": monday.isoformat(), "week": week.to_json(),
                          "baseline": [b.to_json() for b in baseline]}, default=str))
    else:
        print("\n".join(markdown(week, baseline, f"# AI delivery ledger — week of {monday.isoformat()}")))
    return 0


if __name__ == "__main__":
    sys.exit(main())
