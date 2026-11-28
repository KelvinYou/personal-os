#!/usr/bin/env python3
# flow: ui
"""Mean UI rework rounds per route (figma vs code), from commit trailers. Read-only."""
from __future__ import annotations

import argparse
import subprocess
import sys

from lib.config import ROOT
from lib.ui_rework import UI_PATHSPEC, UiCommit, parse_commit, render, summarise

FIELD, RECORD = "\x1f", "\x1e"
# %(trailers:...) prints only the values of one key; comma separates repeats.
FORMAT = FIELD.join([
    "%H", "%s",
    "%(trailers:key=UI-Rework,valueonly,separator=%x2c)",
    "%(trailers:key=UI-Route,valueonly,separator=%x2c)",
]) + RECORD


def read_commits(since: str) -> list[UiCommit]:
    out = subprocess.run(
        ["git", "log", f"--since={since}", f"--format={FORMAT}", "--", *UI_PATHSPEC],
        cwd=ROOT, capture_output=True, text=True, check=True,
    ).stdout
    commits = []
    for rec in out.split(RECORD):
        rec = rec.strip("\n")
        if not rec:
            continue
        sha, subject, rework, route = (rec.split(FIELD) + ["", "", "", ""])[:4]
        commits.append(parse_commit(sha, subject, rework.strip(), route.strip()))
    return commits


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--since", default="30 days ago", help="git --since value (default: 30 days ago)")
    args = parser.parse_args()
    print(render(summarise(read_commits(args.since)), args.since))
    return 0  # reporting only: missing records warn, never fail


if __name__ == "__main__":
    sys.exit(main())
