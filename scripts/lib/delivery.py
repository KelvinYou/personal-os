"""AI delivery ledger: weekly outcome metrics for AI-assisted work in this repo.

Why: self-reported AI speedups overshoot measured ones by ~40 points (METR 2025), so
workflow changes are judged on outcomes, not feel (reports/AI coding workflow 2026.md,
"Keep a narrow parallel lane, and measure outcomes instead of feel"). This repo commits
straight to main, so the commit stands in for the merged PR.

Pure parsing and summarising; git and file access live in the caller
(scripts/delivery_ledger.py). Read-only. No thresholds: it reports numbers against the
owner's own trailing baseline and does not judge them.
"""
from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field
from datetime import datetime
from pathlib import Path
from statistics import median

RECORD_SEP, FIELD_SEP, BODY_END = "\x1e", "\x1f", "\x1d"
# git log --format producing: sha, committer ISO date, subject, co-authors, body.
GIT_FORMAT = (f"{RECORD_SEP}%H{FIELD_SEP}%cI{FIELD_SEP}%s{FIELD_SEP}"
              f"%(trailers:key=Co-authored-by,valueonly,separator=|){FIELD_SEP}%b{BODY_END}")

# A co-author naming one of these marks the commit as AI-assisted.
AI_COAUTHOR = re.compile(r"claude|anthropic\.com|codex|openai|copilot|cursor", re.IGNORECASE)
FIX_SUBJECT = re.compile(r"^fix(\([^)]*\))?!?:", re.IGNORECASE)
REVERT = re.compile(r'^Revert "|This reverts commit [0-9a-f]{7,}', re.MULTILINE)
# Derived or vendored files whose line counts say nothing about review effort.
GENERATED = re.compile(r"(^|/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|flows\.json)$"
                       r"|^web/public/assets/")


@dataclass(frozen=True)
class CommitRecord:
    sha: str
    committed: datetime
    subject: str
    ai: bool
    revert: bool
    fix: bool
    lines: int  # added + deleted, generated files excluded


@dataclass
class WeekStats:
    commits: int = 0
    ai_commits: int = 0
    reverts: int = 0
    fixes: int = 0
    median_lines: float | None = None
    max_lines: int | None = None
    output_tokens: int | None = None   # None = transcripts unavailable
    input_tokens: int | None = None    # uncached + cache writes + cache reads
    sessions: int | None = None
    largest: list[str] = field(default_factory=list)

    @property
    def ai_share(self) -> float | None:
        return self.ai_commits / self.commits if self.commits else None

    @property
    def fix_share(self) -> float | None:
        return self.fixes / self.commits if self.commits else None

    @property
    def output_tokens_per_ai_commit(self) -> float | None:
        if self.output_tokens is None or not self.ai_commits:
            return None
        return self.output_tokens / self.ai_commits

    def to_json(self) -> dict:
        return {**asdict(self), "ai_share": self.ai_share, "fix_share": self.fix_share,
                "output_tokens_per_ai_commit": self.output_tokens_per_ai_commit}


def parse_git_log(text: str) -> list[CommitRecord]:
    """Parse `git log --no-merges --numstat --format=GIT_FORMAT` output."""
    out = []
    for record in text.split(RECORD_SEP):
        if not record.strip():
            continue
        head, _, numstat = record.partition(BODY_END)
        parts = head.split(FIELD_SEP)
        if len(parts) != 5:
            continue
        sha, iso, subject, coauthors, body = parts
        lines = 0
        for row in numstat.strip().splitlines():
            cols = row.split("\t")
            if len(cols) != 3 or GENERATED.search(cols[2]):
                continue
            lines += sum(int(c) for c in cols[:2] if c.isdigit())  # "-" = binary
        out.append(CommitRecord(
            sha=sha, committed=datetime.fromisoformat(iso), subject=subject,
            ai=bool(AI_COAUTHOR.search(coauthors)),
            revert=bool(REVERT.search(f"{subject}\n{body}")),
            fix=bool(FIX_SUBJECT.match(subject)), lines=lines))
    return out


def summarise(commits: list[CommitRecord], top: int = 3) -> WeekStats:
    stats = WeekStats(commits=len(commits),
                      ai_commits=sum(c.ai for c in commits),
                      reverts=sum(c.revert for c in commits),
                      fixes=sum(c.fix for c in commits))
    if commits:
        sizes = [c.lines for c in commits]
        stats.median_lines = median(sizes)
        stats.max_lines = max(sizes)
        biggest = sorted(commits, key=lambda c: c.lines, reverse=True)[:top]
        stats.largest = [f"{c.sha[:7]} {c.lines} lines — {c.subject[:70]}" for c in biggest]
    return stats


def token_usage(paths: list[Path], start: datetime, end: datetime) -> tuple[int, int, int]:
    """(output, input, sessions) for assistant messages timestamped in [start, end).

    Claude Code repeats a message's usage on every content-block line, so usage is
    counted once per message id. Subagent transcripts are included by the caller.
    """
    seen: set[str] = set()
    output = inp = 0
    sessions: set[str] = set()
    for path in paths:
        try:
            handle = path.open(encoding="utf-8", errors="replace")
        except OSError:
            continue
        with handle:
            for line in handle:
                if '"assistant"' not in line or '"usage"' not in line:
                    continue
                try:
                    obj = json.loads(line)
                except json.JSONDecodeError:
                    continue
                msg = obj.get("message") or {}
                mid, usage, ts = msg.get("id"), msg.get("usage"), obj.get("timestamp")
                if obj.get("type") != "assistant" or not mid or not usage or not ts or mid in seen:
                    continue
                when = datetime.fromisoformat(ts.replace("Z", "+00:00"))
                if not start <= when < end:
                    continue
                seen.add(mid)
                output += usage.get("output_tokens") or 0
                inp += sum(usage.get(k) or 0 for k in
                           ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"))
                sessions.add(obj.get("sessionId") or path.stem)
    return output, inp, len(sessions)


def _pct(v: float | None) -> str:
    return "n/a" if v is None else f"{v:.0%}"


def _num(v: float | None, digits: int = 0) -> str:
    if v is None:
        return "n/a"
    if abs(v) >= 1_000_000:
        return f"{v / 1_000_000:.1f}M"
    if abs(v) >= 10_000:
        return f"{v / 1_000:.0f}k"
    return f"{v:,.{digits}f}"


def _mean(values: list[float | None]) -> float | None:
    vals = [v for v in values if v is not None]
    return sum(vals) / len(vals) if vals else None


def markdown(week: WeekStats, baseline: list[WeekStats], heading: str) -> list[str]:
    """Table of this week against the mean of the trailing baseline weeks."""
    n = len(baseline)
    rows = [
        ("Commits (no merges)", _num(week.commits), _num(_mean([b.commits for b in baseline]), 1)),
        ("AI-assisted share", _pct(week.ai_share), _pct(_mean([b.ai_share for b in baseline]))),
        ("Reverts", _num(week.reverts), _num(_mean([b.reverts for b in baseline]), 1)),
        ("Fix-commit share", _pct(week.fix_share), _pct(_mean([b.fix_share for b in baseline]))),
        ("Median commit size (lines)", _num(week.median_lines), _num(_mean([b.median_lines for b in baseline]))),
        ("Largest commit (lines)", _num(week.max_lines), _num(_mean([b.max_lines for b in baseline]))),
        ("Claude sessions", _num(week.sessions), _num(_mean([b.sessions for b in baseline]), 1)),
        ("Output tokens", _num(week.output_tokens), _num(_mean([b.output_tokens for b in baseline]))),
        ("Input tokens (incl. cache)", _num(week.input_tokens), _num(_mean([b.input_tokens for b in baseline]))),
        ("Output tokens per AI commit", _num(week.output_tokens_per_ai_commit),
         _num(_mean([b.output_tokens_per_ai_commit for b in baseline]))),
    ]
    lines = [heading, "",
             f"| Metric | This week | Mean of previous {n} weeks |", "| --- | --- | --- |"]
    lines += [f"| {name} | {cur} | {base} |" for name, cur, base in rows]
    lines.append("")
    if week.largest:
        lines.append("Largest commits this week (small diffs review and merge more reliably):")
        lines += [f"- {item}" for item in week.largest]
        lines.append("")
    lines.append("- Outcome signals: reverts and fix-commit share falling while commits hold "
                 "means a workflow change helped; rising means it moved cost into rework.")
    if week.output_tokens is None:
        lines.append("- [Status: Warning] Claude Code transcripts unavailable; token rows are n/a.")
    lines.append("")
    return lines
