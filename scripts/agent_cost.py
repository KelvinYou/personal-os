#!/usr/bin/env python3
# flow: eval
"""Agent cost per unit of work, for every lab repo, from the real Claude Code transcripts.

One meter for all repos (social-lab posts, game-script-lab games, …) so "the automation gets faster and
uses fewer tokens" is measured the same way everywhere. Per-repo rules live in config/agent_cost.json:
what a unit is (a post folder, a game), which Bash calls were the agent driving the phone by hand, and
which were the repo's own scripts. Rows go to reports/agent-cost/<repo>.jsonl.

  python3 scripts/agent_cost.py record <repo> <unit> [--task post] [--policy …] [--sessions id,id] [--note …]
  python3 scripts/agent_cost.py table [<repo>] [--unit <id>]
  python3 scripts/agent_cost.py session <id> [--repo <repo>]     metrics of one transcript, nothing written

Metrics per row:
  tokens        input + cache read + cache write + output, counted once per API request; a session that
                worked on several units is split by how often it names each (a unit named fewer than
                min_mentions times is a passing reference, not work)
  tool_calls    all agent tool calls; manual_phone = Bash calls matching the repo's `manual` rule and not
                its `script` rule; script = Bash calls matching `script`
  minutes       first to last message of each session, split the same way
  requests      API requests; base_ctx = context of a session's first request (system prompt, tools, MCP,
                CLAUDE.md, memory), mean_ctx / max_ctx = context re-read per request; images = image tool
                results (screenshots, PNG reads), each stays in context for the rest of the session.
                tokens ≈ requests × base_ctx + requests² × (growth per step) / 2, so long sessions cost
                quadratically: requests is the number to push down first
  mixed_sessions sessions that spent < mixed_share of their tokens on this unit (one unit per session)
Budgets (config/agent_cost.json `budgets`, per-repo overrides): `record` prints one warning per broken budget.
Start lab sessions lean with `scripts/claude-lab <repo>` (no MCP, no connectors, unused plugins off).
  run_errors    rows in the repo's runlog for this unit with an `error` (when the repo has one)

Sessions are found by searching every transcript under ~/.claude/projects (subagents included) for the
unit id, because most lab work is started from the personal-os folder. Pass --sessions to pin them.
A flow change that does not lower tokens or manual_phone per unit is not an improvement.

Stdlib only, like session_eval.py: this has to run when the venv is broken.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
CONFIG = PROJECT_ROOT / "config" / "agent_cost.json"
OUT_DIR = PROJECT_ROOT / "reports" / "agent-cost"
PROJECTS = Path(os.environ.get("CLAUDE_PROJECTS_DIR") or Path.home() / ".claude" / "projects")
USAGE_KEYS = ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens", "output_tokens")
SPLIT = ("tokens", "cache_read", "output", "tool_calls", "manual_phone", "script", "minutes", "requests", "images")


def load_config(path: Path = CONFIG) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def repo_rules(repo: str, config: dict | None = None) -> dict:
    config = config or load_config()
    if repo not in config["repos"]:
        raise SystemExit(f"unknown repo {repo!r}; known: {', '.join(config['repos'])} (config/agent_cost.json)")
    return config["repos"][repo]


def session_metrics(path: Path, rules: dict) -> dict:
    """Tokens (once per request), tool calls by kind, wall time, and how often each unit is named."""
    unit_re, manual_re, script_re = (re.compile(rules[k]) for k in ("unit_pattern", "manual", "script"))
    seen: set[str] = set()
    contexts: list[int] = []
    images = 0
    usage: Counter = Counter()
    calls: Counter = Counter()
    units: Counter = Counter()
    first = last = None
    with path.open(encoding="utf-8", errors="replace") as f:
        for line in f:
            for unit in unit_re.findall(line):
                units[unit if isinstance(unit, str) else unit[0]] += 1
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            ts = row.get("timestamp")
            if ts:
                first = first or ts
                last = ts
            msg = row.get("message")
            if row.get("type") == "user" and isinstance(msg, dict) and isinstance(msg.get("content"), list):
                images += sum(1 for b in msg["content"] if isinstance(b, dict) and b.get("type") == "tool_result"
                              and isinstance(b.get("content"), list)
                              and any(isinstance(x, dict) and x.get("type") == "image" for x in b["content"]))
            if row.get("type") != "assistant" or not isinstance(msg, dict):
                continue
            key = row.get("requestId") or msg.get("id")
            u = msg.get("usage") or {}
            if key and key not in seen and u:
                seen.add(key)
                for k in USAGE_KEYS:
                    usage[k] += int(u.get(k) or 0)
                contexts.append(sum(int(u.get(k) or 0) for k in USAGE_KEYS[:3]))
            for block in msg.get("content") or []:
                if not isinstance(block, dict) or block.get("type") != "tool_use":
                    continue
                calls["tool_calls"] += 1
                if block.get("name") != "Bash":
                    continue
                cmd = json.dumps(block.get("input") or {}, ensure_ascii=False)
                if script_re.search(cmd):
                    calls["script"] += 1
                elif manual_re.search(cmd):
                    calls["manual_phone"] += 1
    minutes = 0.0
    if first and last:
        t0, t1 = (datetime.fromisoformat(t.replace("Z", "+00:00")) for t in (first, last))
        minutes = round((t1 - t0).total_seconds() / 60, 1)
    return {"tokens": sum(usage.values()), "cache_read": usage["cache_read_input_tokens"],
            "output": usage["output_tokens"], "tool_calls": calls["tool_calls"],
            "manual_phone": calls["manual_phone"], "script": calls["script"], "minutes": minutes,
            "requests": len(contexts), "images": images,
            "base_ctx": contexts[0] if contexts else 0,
            "mean_ctx": round(sum(contexts) / len(contexts)) if contexts else 0,
            "max_ctx": max(contexts, default=0),
            "units": dict(units), "started": first}


def share(metrics: dict, unit: str, min_mentions: int) -> float:
    """This unit's share of a session, by how often the session names it among the units it worked on."""
    worked = {u: n for u, n in metrics["units"].items() if n >= min_mentions}
    worked.setdefault(unit, metrics["units"].get(unit, 0))
    total = sum(worked.values())
    return worked[unit] / total if total else 1.0


def transcripts(root: Path = PROJECTS) -> list[Path]:
    return sorted(root.rglob("*.jsonl")) if root.exists() else []


def find_sessions(unit: str, rules: dict, min_mentions: int, root: Path = PROJECTS) -> list[Path]:
    """Sessions that name the unit through the repo's unit_pattern, not as a bare string: `2048` alone
    matches token limits and image sizes, `games/2048` does not."""
    needle, unit_re = unit.encode(), re.compile(rules["unit_pattern"])
    hits = []
    for p in transcripts(root):
        text = p.read_bytes()
        if text.count(needle) < min_mentions:
            continue
        found = unit_re.findall(text.decode("utf-8", errors="replace"))
        if sum((u if isinstance(u, str) else u[0]) == unit for u in found) >= min_mentions:
            hits.append(p)
    return hits


def session_path(sid: str, root: Path = PROJECTS) -> Path:
    hits = [p for p in transcripts(root) if p.stem == sid or p.stem.startswith(sid)]
    if len(hits) != 1:
        raise SystemExit(f"{len(hits)} transcripts match {sid!r} under {root}")
    return hits[0]


def run_errors(rules: dict, unit: str) -> int:
    path = Path(os.path.expanduser(rules.get("runlog") or ""))
    if not rules.get("runlog") or not path.is_file():
        return 0
    key = rules.get("runlog_key") or "unit"
    n = 0
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            row = json.loads(line)
        except json.JSONDecodeError:
            continue
        n += bool(row.get(key) == unit and row.get("error"))
    return n


def budgets(rules: dict, config: dict | None = None) -> dict:
    return {**(config or load_config()).get("budgets", {}), **rules.get("budgets", {})}


def warnings(row: dict, limits: dict) -> list[str]:
    """Which budget the row broke, each with the fix."""
    x, out = row["metrics"], []
    if x.get("mixed_sessions"):
        out.append(f"{x['mixed_sessions']} session(s) also worked on other units: one unit per session, then end it")
    if x.get("requests", 0) > limits.get("requests", float("inf")):
        out.append(f"{x['requests']} requests > budget {limits['requests']}: fewer, bigger script calls; "
                   "long runs in the background, not sleep/poll; start a fresh session per unit")
    if x.get("images", 0) > limits.get("images", float("inf")):
        out.append(f"{x['images']} images > budget {limits['images']}: read screen text (ui / OCR keywords) "
                   "or one contact sheet, not each screenshot")
    if x.get("base_ctx", 0) > limits.get("base_ctx", float("inf")):
        out.append(f"start context {x['base_ctx']} > budget {limits['base_ctx']}: start the session with "
                   "scripts/claude-lab <repo> (no MCP, connectors or unused plugins)")
    if x.get("mean_ctx", 0) > limits.get("mean_ctx", float("inf")):
        out.append(f"mean context {x['mean_ctx']} > budget {limits['mean_ctx']}: avoid large file reads and "
                   "single-image checks, keep long outputs out of context, end the session after the unit")
    return out


def unit_row(repo: str, unit: str, sessions: list[Path], rules: dict, min_mentions: int,
             task: str, policy: str, note: str, mixed_share: float = 0.8) -> dict:
    totals: Counter = Counter()
    bases, ctx_weight, mixed = [], 0.0, 0
    for path in sessions:
        m = session_metrics(path, rules)
        part = share(m, unit, min_mentions)
        for k in SPLIT:
            totals[k] += m[k] * part
        if m["requests"] and "subagents" not in path.parts:
            bases.append(m["base_ctx"])
            ctx_weight += m["mean_ctx"] * m["requests"] * part
            mixed += part < mixed_share
        totals["max_ctx"] = max(totals["max_ctx"], m["max_ctx"])
    metrics = {k: round(totals[k], 1) if k == "minutes" else round(totals[k]) for k in SPLIT}
    metrics["base_ctx"] = round(sum(bases) / len(bases)) if bases else 0
    metrics["mean_ctx"] = round(ctx_weight / totals["requests"]) if totals["requests"] else 0
    metrics["max_ctx"] = totals["max_ctx"]
    metrics["mixed_sessions"] = mixed
    metrics["run_errors"] = run_errors(rules, unit)
    return {"at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "repo": repo, "task": task,
            "unit": unit, "policy": policy, "n": 1, "sessions": [p.stem for p in sessions],
            "metrics": metrics, "note": note}


def out_file(repo: str) -> Path:
    return OUT_DIR / f"{repo}.jsonl"


def read_rows(repo: str | None = None, out_dir: Path | None = None) -> list[dict]:
    out_dir = out_dir or OUT_DIR
    files = [out_dir / f"{repo}.jsonl"] if repo else sorted(out_dir.glob("*.jsonl"))
    rows = []
    for f in files:
        if f.exists():
            rows += [json.loads(l) for l in f.read_text(encoding="utf-8").splitlines() if l.strip()]
    return rows


def render(rows: list[dict]) -> str:
    if not rows:
        return "No rows yet: `agent_cost.py record <repo> <unit>` after each unit of work."
    head = ["repo", "unit", "policy", "tokens", "req", "base", "mean", "max", "img", "mixed", "calls", "manual",
            "script", "min", "date"]
    m = lambda v: f"{v / 1e6:.1f}M" if v >= 1e6 else f"{v / 1e3:.0f}k"
    opt = lambda x, k, f=str: f(x[k]) if k in x else "-"
    body = []
    for r in rows:
        x = r["metrics"]
        body.append([r["repo"], r["unit"][:30], r["policy"], m(x["tokens"]), opt(x, "requests"), opt(x, "base_ctx", m),
                     opt(x, "mean_ctx", m), opt(x, "max_ctx", m), opt(x, "images"), opt(x, "mixed_sessions"),
                     str(x["tool_calls"]), str(x["manual_phone"]), str(x["script"]), str(x["minutes"]), r["at"][:10]])
    w = [max(len(h), *(len(b[i]) for b in body)) for i, h in enumerate(head)]
    line = lambda r: "  ".join(c.ljust(w[i]) for i, c in enumerate(r)).rstrip()
    return "\n".join([line(head)] + [line(b) for b in body])


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = p.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("record")
    r.add_argument("repo")
    r.add_argument("unit")
    r.add_argument("--task", default="")
    r.add_argument("--policy", default="")
    r.add_argument("--sessions", default="")
    r.add_argument("--note", default="")
    t = sub.add_parser("table")
    t.add_argument("repo", nargs="?")
    t.add_argument("--unit")
    s = sub.add_parser("session")
    s.add_argument("id")
    s.add_argument("--repo", default="social-lab")
    args = p.parse_args(argv)
    config = load_config()
    if args.cmd == "session":
        print(json.dumps(session_metrics(session_path(args.id), repo_rules(args.repo, config)),
                         ensure_ascii=False, indent=2))
    elif args.cmd == "record":
        rules = repo_rules(args.repo, config)
        unit = Path(args.unit).name
        min_mentions = int(config.get("min_mentions", 20))
        sessions = [session_path(x) for x in args.sessions.split(",") if x] or find_sessions(unit, rules, min_mentions)
        if not sessions:
            raise SystemExit(f"no transcript names {unit} {min_mentions}+ times; pass --sessions")
        limits = budgets(rules, config)
        row = unit_row(args.repo, unit, sessions, rules, min_mentions, args.task or rules.get("task", "work"),
                       args.policy or rules.get("default_policy", ""), args.note, limits.get("mixed_share", 0.8))
        OUT_DIR.mkdir(parents=True, exist_ok=True)
        with out_file(args.repo).open("a", encoding="utf-8") as out:
            out.write(json.dumps(row, ensure_ascii=False) + "\n")
        print(render([row]))
        for w in warnings(row, limits):
            print(f"over budget: {w}")
    else:
        rows = [r for r in read_rows(args.repo) if not args.unit or r["unit"] == args.unit]
        print(render(rows))
    return 0


if __name__ == "__main__":
    sys.exit(main())
