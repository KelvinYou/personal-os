#!/usr/bin/env python3
# flow: eval
"""Agent cost per unit of work, for every lab repo, from the real Claude Code transcripts.

One meter for all repos (social-lab posts, game-script-lab games, …) so "the automation gets faster and
uses fewer tokens" is measured the same way everywhere. Per-repo rules live in config/agent_cost.json:
what a unit is (a post folder, a game), which Bash calls were the agent driving the phone by hand, and
which were the repo's own scripts. Rows go to reports/agent-cost/<repo>.jsonl.

  python3 scripts/agent_cost.py record <repo> <unit> [--task post] [--policy …] [--sessions id,id] [--note …]
  python3 scripts/agent_cost.py sync [<repo>]                    add a row for every finished session that wrote new test cases
  python3 scripts/agent_cost.py table [<repo>] [--unit <id>]
  python3 scripts/agent_cost.py session <id> [--repo <repo>]     metrics of one transcript, nothing written

Metrics per row:
  tokens        input + cache read + cache write + output, counted once per API request; a session that
                worked on several units is split by request: each belongs to the unit the agent's own tool calls
                name most around it. Units named in under half as many requests as the main one are examples it
                read, not work, and requests before the first unit belong to none. Without such calls the
                split falls back to mentions (fewer than min_mentions is a passing reference)
  tool_calls    all agent tool calls; manual_phone = Bash calls matching the repo's `manual` rule and not
                its `script` rule; script = Bash calls matching `script`
  minutes       first to last message of each session, split the same way
  requests      API requests; base_ctx = context of a session's first request (system prompt, tools, MCP,
                CLAUDE.md, memory), mean_ctx / max_ctx = context re-read per request; images = image tool
                results (screenshots, PNG reads), each stays in context for the rest of the session.
                tokens ≈ requests × base_ctx + requests² × (growth per step) / 2, so long sessions cost
                quadratically: requests is the number to push down first
  mixed_sessions sessions that spent < mixed_share of their tokens on this unit (one unit per session)
  new_cases     only for repos with a `case_pattern` (test repos): ids that Write/Edit calls added to files matching
                `case_files`, minus ids already in git when the session started and ids an earlier row owns;
                tokens_per_case and output_per_case divide by it. Debug and run time in the same session count too
Private repos: rules in data/config/agent_cost.json (git-ignored here) are merged over the public config, and
their rows go to data/reports/agent-cost/. This repo is public: never put a work repo in config/agent_cost.json.
Budgets (config/agent_cost.json `budgets`, per-repo overrides): `record` prints one warning per broken budget.
Start lab sessions lean with `scripts/claude-lab <repo>` (no MCP, no connectors, unused plugins off).
  run_errors    rows in the repo's runlog for this unit with an `error` (when the repo has one)

Sessions are found by searching every transcript under ~/.claude/projects (subagents included) for the
unit id, because most lab work is started from the personal-os folder. Pass --sessions to pin them.
Codex sessions (~/.codex/sessions) are read only when pinned by id. Pinned sessions that never name the unit count
in full, for work that is not a post: record social-lab hook-training --task training --sessions <id>
A flow change that does not lower tokens or manual_phone per unit is not an improvement.

Stdlib only, like session_eval.py: this has to run when the venv is broken.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
CONFIG = PROJECT_ROOT / "config" / "agent_cost.json"
OUT_DIR = PROJECT_ROOT / "reports" / "agent-cost"
PRIVATE_CONFIG = PROJECT_ROOT / "data" / "config" / "agent_cost.json"
PRIVATE_OUT_DIR = PROJECT_ROOT / "data" / "reports" / "agent-cost"
CODEX = Path.home() / ".codex" / "sessions"
NEAR = 5   # requests before and after that vote on which unit a request worked on
PROJECTS = Path(os.environ.get("CLAUDE_PROJECTS_DIR") or Path.home() / ".claude" / "projects")
USAGE_KEYS = ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens", "output_tokens")
SPLIT = ("tokens", "cache_read", "output", "tool_calls", "manual_phone", "script", "minutes", "requests", "images")


def load_config(path: Path = CONFIG, private: Path | None = None) -> dict:
    config = json.loads(path.read_text(encoding="utf-8"))
    private = private or PRIVATE_CONFIG
    if private.is_file():
        for repo, rules in json.loads(private.read_text(encoding="utf-8")).get("repos", {}).items():
            config["repos"][repo] = {**rules, "private": True}
    return config


def repo_rules(repo: str, config: dict | None = None) -> dict:
    config = config or load_config()
    if repo not in config["repos"]:
        raise SystemExit(f"unknown repo {repo!r}; known: {', '.join(config['repos'])} (config/agent_cost.json)")
    return config["repos"][repo]


def codex_row(row: dict, state: dict) -> dict:
    """A Codex transcript line in the shape of a Claude Code one; one token_count with a new total = one request."""
    p = row.get("payload") or {}
    kind, out = p.get("type"), {"timestamp": row.get("timestamp")}
    if kind in ("function_call", "custom_tool_call"):
        state.setdefault("calls", []).append(
            {"type": "tool_use", "name": "Bash", "input": {"command": str(p.get("input") or p.get("arguments") or "")}})
    elif kind in ("function_call_output", "custom_tool_call_output") and isinstance(p.get("output"), list):
        shown = [{"type": "image"} for x in p["output"] if isinstance(x, dict) and x.get("type") == "input_image"]
        out |= {"type": "user", "message": {"content": [{"type": "tool_result", "content": shown}]}}
    elif kind == "token_count" and p.get("info") and p["info"]["total_token_usage"] != state.get("total"):
        state["total"], u = p["info"]["total_token_usage"], p["info"]["last_token_usage"]
        state["n"] = state.get("n", 0) + 1
        cached, written = u.get("cached_input_tokens", 0), u.get("cache_write_input_tokens", 0)
        out |= {"type": "assistant", "requestId": f"codex-{state['n']}", "message": {"content": state.pop("calls", []), "usage": {
            "input_tokens": u["input_tokens"] - cached - written, "cache_read_input_tokens": cached,
            "cache_creation_input_tokens": written, "output_tokens": u["output_tokens"]}}}
    return out


def spent_by_unit(tokens: dict[str, int], votes: dict[str, Counter]) -> dict[str, int]:
    """Tokens per unit: a request goes to the unit named most in the tool calls around it, else to the one before."""
    keys, out, owner = list(tokens), Counter(), None
    requests = Counter(u for c in votes.values() for u in c)
    main = max(requests.values(), default=0)
    votes = {k: Counter({u: n for u, n in c.items() if requests[u] * 2 >= main}) for k, c in votes.items()}
    for i, key in enumerate(keys):
        near = sum((votes.get(k, Counter()) for k in keys[max(0, i - NEAR):i + NEAR + 1]), Counter())
        if near:
            top = max(near.values())
            owner = owner if near.get(owner) == top else next(u for u, n in near.items() if n == top)
        if owner:
            out[owner] += tokens[key]
    return dict(out)


def session_metrics(path: Path, rules: dict) -> dict:
    """Tokens (once per request), tool calls by kind, wall time, and how often each unit is named."""
    unit_re, manual_re, script_re = (re.compile(rules[k]) for k in ("unit_pattern", "manual", "script"))
    tool_re, case_re, files_re = (re.compile(rules[k]) if rules.get(k) else None
                                  for k in ("manual_tools", "case_pattern", "case_files"))
    cases: dict[str, set[str]] = {}
    seen: set[str] = set()
    contexts: list[int] = []
    images = 0
    usage: Counter = Counter()
    calls: Counter = Counter()
    units: Counter = Counter()
    tokens: dict[str, int] = {}
    votes: dict[str, Counter] = {}
    codex: dict | None = None
    first = last = None
    with path.open(encoding="utf-8", errors="replace") as f:
        for line in f:
            for unit in unit_re.findall(line):
                units[unit if isinstance(unit, str) else unit[0]] += 1
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            if row.get("type") == "session_meta":
                codex = {}
            if codex is not None:
                row = codex_row(row, codex)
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
                tokens[key] = sum(int(u.get(k) or 0) for k in USAGE_KEYS)
            for block in msg.get("content") or []:
                if not isinstance(block, dict) or block.get("type") != "tool_use":
                    continue
                calls["tool_calls"] += 1
                name, args = block.get("name") or "", block.get("input") or {}
                for unit in unit_re.findall(json.dumps(args, ensure_ascii=False)):
                    votes.setdefault(key, Counter())[unit if isinstance(unit, str) else unit[0]] += 1
                if tool_re and tool_re.search(name):
                    calls["manual_phone"] += 1
                if case_re and name in ("Write", "Edit", "MultiEdit"):
                    target = str(args.get("file_path") or "")
                    unit = unit_re.search(target)
                    if unit and (not files_re or files_re.search(target)):
                        edits = args.get("edits") or [args]
                        after = {i for e in edits for i in case_re.findall(e.get("new_string") or e.get("content") or "")}
                        before = {i for e in edits for i in case_re.findall(e.get("old_string") or "")}
                        cases.setdefault(unit.group(1), set()).update(after - before)
                if name != "Bash":
                    continue
                cmd = json.dumps(args, ensure_ascii=False)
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
            "units": dict(units), "spent": spent_by_unit(tokens, votes), "started": first,
            **({"case_ids": {u: sorted(ids) for u, ids in cases.items() if ids}} if case_re else {})}


def share(metrics: dict, unit: str, min_mentions: int) -> float:
    """This unit's share of a session: its requests, or how often it is named when no tool call names any unit."""
    if metrics.get("spent"):
        return metrics["spent"].get(unit, 0) / metrics["tokens"]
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
    if not hits and root == PROJECTS:
        hits = list(CODEX.rglob(f"rollout-*{sid}*.jsonl"))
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
             task: str, policy: str, note: str, mixed_share: float = 0.8, pinned: bool = False) -> dict:
    totals: Counter = Counter()
    bases, ctx_weight, mixed = [], 0.0, 0
    for path in sessions:
        m = session_metrics(path, rules)
        part = 1.0 if pinned and unit not in m["units"] else share(m, unit, min_mentions)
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


def ids_in_git(rules: dict, before: str) -> set[str]:
    """Case ids already committed when a session started, so editing an old case never counts as a new one."""
    path = Path(os.path.expanduser(rules.get("repo_path") or ""))
    if not rules.get("repo_path") or not path.is_dir():
        return set()
    git = lambda *a: subprocess.run(["git", "-C", str(path), *a], capture_output=True, text=True, errors="replace").stdout
    commit = git("rev-list", "-1", f"--before={before}", "HEAD").strip()
    return set(re.findall(rules["case_pattern"], git("grep", "-hF", rules["case_grep"], commit))) if commit else set()


def sync_rows(repo: str, rules: dict, rows: list[dict], root: Path | None = None, idle_minutes: float = 60,
              known=ids_in_git, min_mentions: int = 20, mixed_share: float = 0.8) -> list[dict]:
    """One row per finished session and unit that wrote new cases. Oldest first: the first session owns an id."""
    done = {sid for r in rows for sid in r.get("sessions", [])}
    owned = {i for r in rows for i in r.get("case_ids", [])}
    found = []
    for main in (root or PROJECTS).glob(f"{rules.get('projects', '*')}/*.jsonl"):
        files = [main, *sorted(main.with_suffix("").glob("subagents/**/*.jsonl"))]
        if main.stem in done or time.time() - max(f.stat().st_mtime for f in files) < idle_minutes * 60:
            continue
        per_file = [session_metrics(f, rules) for f in files]
        ids: dict[str, set[str]] = {}
        for m in per_file:
            for unit, new in m["case_ids"].items():
                ids.setdefault(unit, set()).update(new)
        if ids and per_file[0]["started"]:
            found.append((per_file[0]["started"], files, ids))
    out = []
    for started, files, ids in sorted(found, key=lambda x: x[0]):
        committed = known(rules, started)
        for unit, new in sorted(ids.items()):
            fresh = sorted(new - committed - owned)
            if not fresh:
                continue
            owned.update(fresh)
            row = unit_row(repo, unit, files, rules, min_mentions, rules.get("task", "work"),
                           rules.get("default_policy", ""), "", mixed_share)
            x = row["metrics"]
            x.update(new_cases=len(fresh), tokens_per_case=round(x["tokens"] / len(fresh)),
                     output_per_case=round(x["output"] / len(fresh)))
            out.append({**row, "at": started, "case_ids": fresh})
    return out


def out_file(repo: str, config: dict | None = None) -> Path:
    private = (config or load_config())["repos"].get(repo, {}).get("private")
    return (PRIVATE_OUT_DIR if private else OUT_DIR) / f"{repo}.jsonl"


def append(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as out:
        out.writelines(json.dumps(row, ensure_ascii=False) + "\n" for row in rows)


def read_rows(repo: str | None = None, out_dir: Path | None = None) -> list[dict]:
    if repo:
        files = [out_dir / f"{repo}.jsonl" if out_dir else out_file(repo)]
    else:
        files = [f for d in ([out_dir] if out_dir else [OUT_DIR, PRIVATE_OUT_DIR]) for f in sorted(d.glob("*.jsonl"))]
    rows = []
    for f in files:
        if f.exists():
            rows += [json.loads(l) for l in f.read_text(encoding="utf-8").splitlines() if l.strip()]
    return rows


def render(rows: list[dict]) -> str:
    if not rows:
        return "No rows yet: `agent_cost.py record <repo> <unit>` after each unit of work."
    head = ["repo", "unit", "policy", "tokens", "req", "base", "mean", "max", "img", "mixed", "calls", "manual",
            "script", "min", "cases", "tok/case", "date"]
    m = lambda v: f"{v / 1e6:.1f}M" if v >= 1e6 else f"{v / 1e3:.0f}k"
    opt = lambda x, k, f=str: f(x[k]) if k in x else "-"
    body = []
    for r in rows:
        x = r["metrics"]
        body.append([r["repo"], r["unit"][:30], r["policy"], m(x["tokens"]), opt(x, "requests"), opt(x, "base_ctx", m),
                     opt(x, "mean_ctx", m), opt(x, "max_ctx", m), opt(x, "images"), opt(x, "mixed_sessions"),
                     str(x["tool_calls"]), str(x["manual_phone"]), str(x["script"]), str(x["minutes"]), opt(x, "new_cases"),
                     opt(x, "tokens_per_case", m), r["at"][:10]])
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
    y = sub.add_parser("sync")
    y.add_argument("repo", nargs="?")
    y.add_argument("--idle-minutes", type=float, default=60, help="skip sessions written to more recently than this")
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
                       args.policy or rules.get("default_policy", ""), args.note, limits.get("mixed_share", 0.8), pinned=bool(args.sessions))
        append(out_file(args.repo, config), [row])
        print(render([row]))
        for w in warnings(row, limits):
            print(f"over budget: {w}")
    elif args.cmd == "sync":
        for repo in [args.repo] if args.repo else [k for k, v in config["repos"].items() if v.get("case_pattern")]:
            rules = repo_rules(repo, config)
            if not rules.get("case_pattern"):
                raise SystemExit(f"{repo} has no case_pattern, so there is nothing to sync; use `record`")
            new = sync_rows(repo, rules, read_rows(repo), idle_minutes=args.idle_minutes,
                            min_mentions=int(config.get("min_mentions", 20)),
                            mixed_share=budgets(rules, config).get("mixed_share", 0.8))
            append(out_file(repo, config), new)
            print(f"{repo}: {len(new)} new row(s)")
    else:
        rows = [r for r in read_rows(args.repo) if not args.unit or r["unit"] == args.unit]
        print(render(rows))
    return 0


if __name__ == "__main__":
    sys.exit(main())
