#!/usr/bin/env python3
# flow: logic-check
"""Personal-OS MCP server (stdio, read-only).

Exposes daily logs, alerts, weekly base score, thresholds, decisions, reports
and the profile to any MCP client. All logic lives in scripts/lib/pos_mcp.py.
Data dir: $PERSONAL_OS_DATA, default <repo>/data. Nothing is ever written.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from mcp.server.fastmcp import FastMCP  # noqa: E402

from lib.pos_mcp import PersonalOS  # noqa: E402

mcp = FastMCP("personal-os")
_RO = {"readOnlyHint": True}


def _os() -> PersonalOS:
    return PersonalOS()


@mcp.tool(annotations=_RO)
def get_daily_log(date: str, include_body: bool = True) -> dict:
    """Return one daily log (validated frontmatter + body). date = YYYY-MM-DD."""
    return _os().get_daily_log(date, include_body)


@mcp.tool(annotations=_RO)
def list_daily_logs(start: str | None = None, end: str | None = None, limit: int = 31) -> list[dict]:
    """Summarise daily logs (energy, deep work, sleep, spend) in a date range; newest last."""
    return _os().list_daily_logs(start, end, limit)


@mcp.tool(annotations=_RO)
def list_alerts() -> dict:
    """Evaluate circuit breakers on the latest metrics; returns tripped alerts with actions."""
    return _os().list_alerts()


@mcp.tool(annotations=_RO)
def weekly_score(week_of: str | None = None) -> dict:
    """Deterministic base score (Output/Health/Mental/Habits) for the Mon-Sun week containing week_of (default: this week)."""
    return _os().weekly_score(week_of)


@mcp.tool(annotations=_RO)
def get_thresholds() -> dict:
    """Return the owner's thresholds.yaml as validated by the schema."""
    return _os().get_thresholds()


@mcp.tool(annotations=_RO)
def list_decisions(status: str | None = None) -> list[dict]:
    """List logged decisions; optional status filter (e.g. open)."""
    return _os().list_decisions(status)


@mcp.tool(annotations=_RO)
def get_decision(decision_id: str) -> dict:
    """Return one decision's frontmatter and body by id."""
    return _os().get_decision(decision_id)


@mcp.tool(annotations=_RO)
def list_reports() -> list[str]:
    """List report file names under data/reports/."""
    return _os().list_reports()


@mcp.tool(annotations=_RO)
def get_report(name: str) -> str:
    """Return one report's markdown by file name."""
    return _os().get_report(name)


@mcp.resource("personal-os://profile")
def profile() -> str:
    """Global user profile (routine, diet, training preferences)."""
    return _os().get_profile()


@mcp.resource("personal-os://thresholds")
def thresholds() -> str:
    """thresholds.yaml as JSON."""
    import json
    return json.dumps(_os().get_thresholds(), indent=2)


@mcp.prompt()
def weekly_review(week_of: str = "") -> str:
    """Kick off a weekly review using this server's tools."""
    target = f" for the week of {week_of}" if week_of else " for this week"
    return (
        f"Run my weekly review{target}. Call weekly_score, list_alerts and list_daily_logs, "
        "then summarise wins, risks and 3 priorities. English only; use [Status: OK/Warning/Critical]."
    )


if __name__ == "__main__":
    mcp.run()
