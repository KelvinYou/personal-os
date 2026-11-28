"""UI rework measurement from commit trailers.

Owner of the `UI-Rework` / `UI-Route` trailer contract (see docs/dev-sop.md,
"UI routing"). Pure parsing + summarising; git access lives in the caller.

A UI commit declares how many times owner review sent the UI back (`UI-Rework: N`)
and the route it used (`UI-Route: figma|code`). A commit that touches UI paths but
has no valid trailer is reported as missing, never counted as zero.
"""
from __future__ import annotations

from dataclasses import dataclass, field

ROUTES = ("figma", "code")
# Paths whose changes count as UI work. Tests, lockfiles and docs do not.
UI_PATHSPEC = ("web/app", "web/components")


@dataclass(frozen=True)
class UiCommit:
    sha: str
    subject: str
    rework: int | None  # None = trailer missing or invalid
    route: str | None   # None = trailer missing or invalid
    problems: tuple[str, ...] = ()


@dataclass
class RouteStats:
    commits: int = 0
    total_rework: int = 0

    @property
    def mean(self) -> float | None:
        return self.total_rework / self.commits if self.commits else None


@dataclass
class Summary:
    by_route: dict[str, RouteStats] = field(default_factory=dict)
    missing: list[UiCommit] = field(default_factory=list)


def parse_commit(sha: str, subject: str, rework_raw: str, route_raw: str) -> UiCommit:
    """Validate raw trailer values. Multiple values or bad values are problems."""
    problems: list[str] = []
    rework: int | None = None
    route: str | None = None

    values = [v.strip() for v in rework_raw.split(",") if v.strip()]
    if not values:
        problems.append("UI-Rework missing")
    elif len(values) > 1:
        problems.append("UI-Rework given more than once")
    elif not values[0].isdigit():
        problems.append(f"UI-Rework not a non-negative integer: {values[0]!r}")
    else:
        rework = int(values[0])

    values = [v.strip().lower() for v in route_raw.split(",") if v.strip()]
    if not values:
        problems.append("UI-Route missing")
    elif len(values) > 1:
        problems.append("UI-Route given more than once")
    elif values[0] not in ROUTES:
        problems.append(f"UI-Route must be one of {ROUTES}: {values[0]!r}")
    else:
        route = values[0]

    if problems:  # a half-valid record is not usable data
        rework = route = None
    return UiCommit(sha, subject, rework, route, tuple(problems))


def summarise(commits: list[UiCommit]) -> Summary:
    summary = Summary(by_route={r: RouteStats() for r in ROUTES})
    for c in commits:
        if c.rework is None or c.route is None:
            summary.missing.append(c)
            continue
        stats = summary.by_route[c.route]
        stats.commits += 1
        stats.total_rework += c.rework
    return summary


def render(summary: Summary, since: str) -> str:
    lines = [f"[UI Rework] commits touching {', '.join(UI_PATHSPEC)} since {since}", ""]
    lines.append(f"{'route':<8}{'commits':>8}{'mean rework':>14}")
    for route in ROUTES:
        s = summary.by_route[route]
        mean = f"{s.mean:.2f}" if s.mean is not None else "n/a"
        lines.append(f"{route:<8}{s.commits:>8}{mean:>14}")
    lines.append("")
    if summary.missing:
        lines.append(f"[Status: Warning] {len(summary.missing)} UI commit(s) without a usable record:")
        for c in summary.missing:
            lines.append(f"  · {c.sha[:8]} {c.subject} — {'; '.join(c.problems)}")
    else:
        lines.append("[Status: OK] every UI commit in range carries a record")
    measured = [r for r in ROUTES if summary.by_route[r].commits]
    if len(measured) < len(ROUTES):
        lines.append("[Note] both routes need data before they can be compared")
    return "\n".join(lines)
