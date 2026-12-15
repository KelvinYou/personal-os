#!/usr/bin/env python3
# flow: office
"""Score finished agent sessions for the agent board: value 1-10 plus ways to save tokens or time.

    python3 scripts/session_judge.py           # judge pending sessions now (headless claude -p, no tools)
    python3 scripts/session_judge.py --json    # print stored scores; start a background run if any are pending
Config: office.judge in data/config/thresholds.yaml. Design: docs/design/office-attention-radar.md §3.4.
"""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
import subprocess
import sys
from pathlib import Path

from lib.config import ROOT, load_thresholds
from lib.office import judge
from lib.office.monitor import board_monitor
from lib.office.sources import claude_projects, codex_sessions

CACHE = ROOT / "data" / "runtime" / "ai-office"
STORE = CACHE / "judgements.json"


def monitor_for(office):
    """Judge what /board shows: every repo under home (owner, 2026-12-15)."""
    return board_monitor(codex_sessions(), CACHE, office, claude_projects())


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Print stored scores and start a background run when needed")
    args = parser.parse_args()
    office = load_thresholds().office
    cfg = office.judge if office else None
    enabled = bool(cfg and cfg.enabled)
    if args.json:
        pending = 0
        if enabled:
            try:
                snapshot = monitor_for(office).snapshot()
                pending = len(judge.pending(snapshot, judge.load(STORE), datetime.now(timezone.utc), cfg))
            except (OSError, ValueError, TypeError): pending = 0
            if pending:
                subprocess.Popen([sys.executable, str(Path(__file__).resolve())], cwd=ROOT, start_new_session=True,
                                 stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, close_fds=True)
        print(json.dumps({"schema_version": judge.STORE_VERSION, "enabled": enabled, "pending": pending, "sessions": judge.load(STORE)}, ensure_ascii=False, separators=(",", ":")))
        return 0
    if not enabled:
        print("[Status: Warning] office.judge is not enabled in data/config/thresholds.yaml.")
        return 1
    monitor = monitor_for(office)
    snapshot = monitor.snapshot()
    done = judge.run(snapshot, monitor.paths, STORE, cfg)
    print("[Status: OK] Another judge run is active." if done is None else f"[Status: OK] {done} session(s) scored.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
