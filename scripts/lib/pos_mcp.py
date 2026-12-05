"""Read-only query layer behind scripts/personal_os_mcp.py.

Pure functions over the owner's data directory so they are testable without the
MCP SDK. Nothing here writes. Names that reach the filesystem (dates, decision
ids, report names) are validated and resolved inside their directory.
"""
from __future__ import annotations

import json
import os
import re
from dataclasses import asdict
from datetime import date, timedelta
from pathlib import Path
from typing import Any

import yaml

from .breakers import evaluate
from .config import load_thresholds
from .daily_log import iter_all, iter_week, load, week_bounds
from .metrics import compute_weekly_aggregate, latest_metrics
from .score import compute_base_score
from .schema import Thresholds

ROOT = Path(__file__).resolve().parents[2]
_SAFE_NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]*$")
MAX_BODY_CHARS = 20_000


def data_dir() -> Path:
    return Path(os.environ.get("PERSONAL_OS_DATA") or ROOT / "data")


def _parse_date(value: str) -> date:
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise ValueError(f"date must be YYYY-MM-DD, got {value!r}") from exc


def _safe_file(directory: Path, name: str, suffix: str = ".md") -> Path:
    stem = name[: -len(suffix)] if name.endswith(suffix) else name
    if not _SAFE_NAME.match(stem):
        raise ValueError(f"invalid name {name!r}")
    path = (directory / f"{stem}{suffix}").resolve()
    if directory.resolve() not in path.parents or not path.is_file():
        raise FileNotFoundError(f"{stem}{suffix} not found")
    return path


def _split(content: str) -> tuple[dict, str]:
    parts = content.split("---", 2)
    if len(parts) < 3:
        return {}, content
    return (yaml.safe_load(parts[1]) or {}), parts[2].lstrip("\n")


def _json_safe(obj: Any) -> Any:
    return json.loads(json.dumps(obj, default=str))


class PersonalOS:
    """Facade over one data directory."""

    def __init__(self, root: Path | None = None, thresholds_path: Path | None = None) -> None:
        self.root = Path(root) if root else data_dir()
        self._thresholds_path = thresholds_path

    # --- config ---------------------------------------------------------
    @property
    def daily_dir(self) -> Path:
        return self.root / "daily"

    def thresholds(self) -> Thresholds:
        return load_thresholds(self._thresholds_path or self.root / "config" / "thresholds.yaml")

    def get_thresholds(self) -> dict:
        return _json_safe(self.thresholds().model_dump(exclude_none=True))

    # --- daily logs -----------------------------------------------------
    def get_daily_log(self, day: str, include_body: bool = True) -> dict:
        d = _parse_date(day)
        path = self.daily_dir / f"{d.isoformat()}.md"
        if not path.is_file():
            raise FileNotFoundError(f"no daily log for {d.isoformat()}")
        log = load(path)
        out: dict = {"date": d.isoformat(), "frontmatter": _json_safe(log.model_dump(mode="json"))}
        if include_body:
            _, body = _split(path.read_text(encoding="utf-8"))
            out["body"] = body[:MAX_BODY_CHARS]
            out["body_truncated"] = len(body) > MAX_BODY_CHARS
        return out

    def list_daily_logs(self, start: str | None = None, end: str | None = None, limit: int = 31) -> list[dict]:
        lo = _parse_date(start) if start else None
        hi = _parse_date(end) if end else None
        rows = []
        for log in iter_all(self.daily_dir):
            if (lo and log.date < lo) or (hi and log.date > hi):
                continue
            rows.append({
                "date": log.date.isoformat(),
                "energy_level": log.energy_level,
                "deep_work_hours": log.deep_work_hours,
                "mental_load": log.mental_load,
                "sleep_hours": log.sleep.duration,
                "spend_total": sum(s.amount for s in log.daily_spend if s.amount is not None) or None,
                "primary_blocker": log.primary_blocker,
            })
        return rows[-max(1, min(limit, 366)):]

    # --- alerts & score -------------------------------------------------
    def list_alerts(self) -> dict:
        cfg = self.thresholds()
        logs = list(iter_all(self.daily_dir))
        metrics = latest_metrics(logs, cfg.sleep.baseline_hours, cfg.sleep.debt_window_days, sleep_cfg=cfg.sleep)
        tripped = evaluate(metrics, cfg.circuit_breakers)
        return {
            "logs_considered": len(logs),
            "metrics": _json_safe(metrics),
            "alerts": [
                {"name": t.name, "metric": t.metric, "actual": t.actual, "operator": t.operator,
                 "threshold": t.threshold, "enforcement": t.enforcement, "actions": t.actions}
                for t in tripped
            ],
            "note": "No alert is not proof of recovery when measurements are missing.",
        }

    def weekly_score(self, week_of: str | None = None) -> dict:
        cfg = self.thresholds()
        monday = week_bounds(_parse_date(week_of)) if week_of else week_bounds()
        week_logs = list(iter_week(monday, self.daily_dir))
        all_logs = list(iter_all(self.daily_dir))
        agg = compute_weekly_aggregate(
            week_logs, all_logs, cfg.sleep.baseline_hours, cfg.sleep.debt_window_days,
            today=monday + timedelta(days=6), sleep_cfg=cfg.sleep,
        )
        bs = compute_base_score(agg, week_logs, cfg.scoring, caffeine_cutoff=cfg.caffeine.cutoff_time)
        dims = {}
        for dim in (bs.output, bs.health, bs.mental, bs.habits):
            dims[dim.name] = {
                "points": dim.points, "max": dim.max_points,
                "criteria": [asdict(c) for c in dim.criteria],
            }
        return _json_safe({
            "week_monday": monday.isoformat(),
            "days_logged": agg.days_logged,
            "total": bs.total,
            "complete": bs.complete,
            "summary": bs.summary_line(),
            "dimensions": dims,
            "note": "Base score only: subjective criteria stay unavailable until judged in weekly-review.",
        })

    # --- decisions ------------------------------------------------------
    def list_decisions(self, status: str | None = None) -> list[dict]:
        rows = []
        for fp in sorted((self.root / "decisions").glob("*.md")):
            meta, _ = _split(fp.read_text(encoding="utf-8"))
            if status and str(meta.get("status")) != status:
                continue
            rows.append({k: meta.get(k) for k in
                         ("id", "date_decided", "category", "stakes", "status", "review_date", "expected_outcome")})
        return _json_safe(rows)

    def get_decision(self, decision_id: str) -> dict:
        path = _safe_file(self.root / "decisions", decision_id)
        meta, body = _split(path.read_text(encoding="utf-8"))
        return _json_safe({"frontmatter": meta, "body": body[:MAX_BODY_CHARS]})

    # --- reports & profile ---------------------------------------------
    def list_reports(self) -> list[str]:
        return sorted(p.name for p in (self.root / "reports").glob("*.md"))

    def get_report(self, name: str) -> str:
        return _safe_file(self.root / "reports", name).read_text(encoding="utf-8")[:MAX_BODY_CHARS]

    def get_profile(self) -> str:
        path = self.root / "user_profile.md"
        if not path.is_file():
            raise FileNotFoundError("user_profile.md not found")
        return path.read_text(encoding="utf-8")[:MAX_BODY_CHARS]
