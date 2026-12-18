"""AI value score and savings tips for finished agent sessions (docs/design/office-attention-radar.md §3.4).

The owner chose an automatic judge over self-rating (2026-12-14), overriding session_eval's
"no self-grading" rule for this board only. A trimmed digest of each finished session goes to a
headless `claude -p` call with no tools, no saved session and a JSON schema. Results live in the
private runtime store; the observation snapshot and its cache stay free of transcript text.
"""
from __future__ import annotations

from collections import Counter
from datetime import datetime, timedelta, timezone
import fcntl
import json
import os
from pathlib import Path
import subprocess
import tempfile
from typing import Callable

from lib.office.attention import iso, timestamp
from lib.schema import OfficeJudgeCfg

STORE_VERSION = 1
FINISHED = {"review", "done"}
SCHEMA = {
    "type": "object", "additionalProperties": False,
    "required": ["value", "value_reason", "outcome", "savings"],
    "properties": {
        "value": {"type": "integer", "minimum": 1, "maximum": 10},
        "value_reason": {"type": "string", "maxLength": 240},
        "outcome": {"type": "string", "maxLength": 200},
        "savings": {"type": "array", "maxItems": 3, "items": {"type": "string", "maxLength": 200}},
    },
}
PROMPT = """You review one finished AI coding-agent session for its owner, a solo developer who runs many
agent sessions a day. Judge from the digest below only.

value: 1-10, what the session was worth to the owner. 9-10 shipped something durable they asked for
(working code, a published post, a decision with evidence). 5-6 useful progress or a clear answer.
1-3 abandoned, mostly corrections, or nothing lasting. Owner corrections and repeated tool errors lower it.
value_reason: one sentence why.
outcome: one sentence, what concretely exists now that did not before.
savings: up to 3 specific ways the same result could have cost fewer tokens or less time. Base each on
the facts and size it from the numbers shown (dollars, calls, turns), not a stock percentage:
- Context: "cache read" is summed over every turn, so it is not the context size; use the context-per-turn
  line. Every agent turn already carries about {baseline} tokens of system prompt and tools, which /clear
  cannot remove. Suggest /clear or splitting the task only when the median turn is above {long}.
- Many tool calls per prompt mean exploration that a search subagent or a sharper prompt would cut;
  many sleep/tail/poll commands mean waiting that a background run with a completion notice would cut.
- An expensive model on a simple lookup could use a cheaper model; repeated errors mean a wrong approach.
Leave out any tip that would save less than ${min_saving:.2f} on this session's cost. Empty list if it was lean.

Write value_reason, outcome and savings in the language the owner wrote their prompts in.

"""


def prompt(cfg: OfficeJudgeCfg) -> str:
    return PROMPT.format(baseline=cfg.baseline_context_tokens, long=cfg.long_context_tokens, min_saving=cfg.min_saving_usd)


def _text(content: object) -> str:
    if isinstance(content, str): return content
    if isinstance(content, list):
        return "\n".join(str(b.get("text", "")) for b in content if isinstance(b, dict) and b.get("type") in {"text", "input_text", "output_text"})
    return ""


def digest(runtime: str, path: Path, limit: int) -> str:
    """Owner prompts, agent replies (trimmed), tool counts and errors. Injected system text is skipped."""
    prompts: list[str] = []; replies: list[str] = []; tools: Counter = Counter(); errors = 0
    contexts: dict[str, int] = {}  # model turn -> input tokens it carried (cached included)
    with path.open("rb") as stream:
        for raw in stream:
            try: record = json.loads(raw)
            except (ValueError, UnicodeError): continue
            if not isinstance(record, dict): continue
            if runtime == "claude":
                message = record.get("message") if isinstance(record.get("message"), dict) else {}
                content = message.get("content")
                if record.get("type") == "user" and not record.get("isMeta"):
                    if isinstance(content, list):
                        errors += sum(1 for b in content if isinstance(b, dict) and b.get("type") == "tool_result" and b.get("is_error"))
                    text = _text(content).strip()
                    if text and not text.startswith(("<", "This session is being continued")): prompts.append(text)
                elif record.get("type") == "assistant" and isinstance(content, list):
                    usage = message.get("usage") if isinstance(message.get("usage"), dict) else {}
                    if usage:  # one API call can span several records; the message id keys it
                        contexts[str(message.get("id") or len(contexts))] = sum(int(usage.get(k) or 0) for k in ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"))
                    tools.update(b.get("name", "?") for b in content if isinstance(b, dict) and b.get("type") == "tool_use")
                    text = _text(content).strip()
                    if text: replies.append(text)
            elif record.get("type") == "event_msg" and isinstance(record.get("payload"), dict) and record["payload"].get("type") == "token_count":
                last = ((record["payload"].get("info") or {}).get("last_token_usage") or {})
                if last.get("input_tokens"): contexts[str(len(contexts))] = int(last["input_tokens"])  # Codex input already counts cached
            elif record.get("type") == "response_item":
                payload = record.get("payload") if isinstance(record.get("payload"), dict) else {}
                kind = payload.get("type")
                if kind == "message" and payload.get("role") in {"user", "assistant"}:
                    text = _text(payload.get("content")).strip()
                    if text and not text.startswith("<"): (prompts if payload["role"] == "user" else replies).append(text)
                elif kind in {"function_call", "custom_tool_call", "local_shell_call"}:
                    tools[str(payload.get("name") or kind)] += 1
                elif kind in {"function_call_output", "custom_tool_call_output"} and "error" in str(payload.get("output", ""))[:400].lower():
                    errors += 1
    head = [f"Tool calls: {sum(tools.values())} ({', '.join(f'{n}×{c}' for n, c in tools.most_common(8)) or 'none'}); failed tool results: {errors}; owner prompts: {len(prompts)}.",
            context_line(list(contexts.values()))]
    budget = max(0, limit - sum(map(len, head)))
    owner = _fit([f"OWNER: {p[:800]}" for p in prompts], budget * 6 // 10)
    agent = _fit([f"AGENT: {r[:400]}" for r in replies], budget - sum(map(len, owner)))
    return "\n".join(head + ["", "Owner prompts:"] + owner + ["", "Agent replies (first and last):"] + agent)


def context_line(sizes: list[int]) -> str:
    if not sizes: return "Context per model turn: unknown."
    ordered = sorted(sizes)
    return f"Context per model turn: median {ordered[len(ordered) // 2]}, peak {ordered[-1]} tokens over {len(ordered)} turns."


def empty(session: dict) -> bool:
    """No tokens and no cost: an opened-and-closed session with nothing to judge."""
    return not any((session.get("usage") or {}).values()) and not session.get("cost_usd")


def _fit(items: list[str], budget: int) -> list[str]:
    """Keep the start and the end; the middle becomes a count."""
    if sum(map(len, items)) <= budget: return items
    head = tail = used = 0
    while head + tail < len(items):
        front = head <= tail
        item = items[head] if front else items[len(items) - 1 - tail]
        if used + len(item) > budget: break
        used += len(item); head += front; tail += not front
    return items[:head] + [f"[... {len(items) - head - tail} more ...]"] + (items[len(items) - tail:] if tail else [])


def facts(session: dict, launched: list[dict]) -> str:
    usage = session.get("usage") or {}
    runs = sum(s.get("cost_usd") or 0 for s in launched)
    subs = sum(s.get("cost_usd") or 0 for s in session.get("subagents", []))
    start, end = timestamp(session.get("started_at")), timestamp(session.get("last_event_at"))
    minutes = round((end - start).total_seconds() / 60) if start and end else None
    return (f"Title: {session.get('title') or 'untitled'}\nRuntime: {session['runtime']}, model {session.get('model') or 'unknown'}\n"
            f"Span: {minutes} min\nTokens: input {usage.get('input', 0)}, output {usage.get('output', 0)}, cache read {usage.get('cache_read', 0)}, cache write {usage.get('cache_write', 0)}\n"
            f"Estimated list-price cost: ${session.get('cost_usd') or 0:.2f} own, ${subs:.2f} subagents, ${runs:.2f} in {len(launched)} codex exec runs it started\n")


Runner = Callable[[str, OfficeJudgeCfg], dict | None]


def claude_runner(prompt: str, cfg: OfficeJudgeCfg) -> dict | None:
    """No tools, no settings, no saved session, outside the workspace: the judge never appears on the board."""
    env = {k: v for k, v in os.environ.items() if k != "CLAUDECODE"}
    cmd = ["claude", "-p", prompt, "--model", cfg.model, "--no-session-persistence", "--tools", "", "--setting-sources", "",
           "--output-format", "json", "--json-schema", json.dumps(SCHEMA), "--max-budget-usd", str(cfg.max_budget_usd)]
    try:
        done = subprocess.run(cmd, cwd=tempfile.gettempdir(), env=env, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=cfg.timeout_seconds)
        result = json.loads(done.stdout)
    except (subprocess.TimeoutExpired, OSError, ValueError): return None
    if done.returncode != 0 or result.get("is_error"): return None
    out = result.get("structured_output")
    if not isinstance(out, dict): return None
    out["judge_cost_usd"] = result.get("total_cost_usd")
    return out


def valid(out: dict | None) -> dict | None:
    if not isinstance(out, dict): return None
    value, savings = out.get("value"), out.get("savings")
    if not isinstance(value, int) or not 1 <= value <= 10 or not isinstance(savings, list): return None
    text = lambda v, n: " ".join(str(v).split())[:n]
    return {"value": value, "value_reason": text(out.get("value_reason", ""), 240), "outcome": text(out.get("outcome", ""), 200),
            "savings": [text(s, 200) for s in savings[:3] if str(s).strip()],
            "judge_cost_usd": out["judge_cost_usd"] if isinstance(out.get("judge_cost_usd"), (int, float)) else None}


def load(store: Path) -> dict:
    try:
        raw = json.loads(store.read_text())
        return raw.get("sessions", {}) if isinstance(raw, dict) and raw.get("schema_version") == STORE_VERSION else {}
    except (FileNotFoundError, ValueError): return {}


def save(store: Path, sessions: dict) -> None:
    if store.is_symlink(): raise ValueError("unsafe_cache_path")
    temp = store.with_suffix(".tmp")
    fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, "w") as out: json.dump({"schema_version": STORE_VERSION, "sessions": sessions}, out, ensure_ascii=False)
    os.replace(temp, store)


def pending(snapshot: dict, judged: dict, now: datetime, cfg: OfficeJudgeCfg) -> list[dict]:
    """Finished top-level sessions from today (local) that are unscored, or resumed since a score older than the rejudge window.

    A stale score is refreshed whatever day the session ended: a session scored early and then resumed
    must not keep its first score once the day rolls over. Empty sessions are never scored.
    """
    midnight = now.astimezone().replace(hour=0, minute=0, second=0, microsecond=0)
    out = []
    for s in snapshot["sessions"]:
        last = timestamp(s.get("last_event_at"))
        if s["attention"] not in FINISHED or s.get("parent_session_id") or s.get("launched_by") or not last or empty(s): continue
        prior = judged.get(s["session_id"])
        stale = bool(prior) and prior.get("last_event_at") != s["last_event_at"]
        if last < midnight and not stale: continue
        if prior and (not stale or now - (timestamp(prior.get("judged_at")) or now) < timedelta(seconds=cfg.rejudge_after_seconds)): continue
        out.append(s)
    return sorted(out, key=lambda s: s["last_event_at"], reverse=True)


def run(snapshot: dict, paths: dict[str, tuple[str, Path]], store: Path, cfg: OfficeJudgeCfg, runner: Runner = claude_runner, now: datetime | None = None) -> int | None:
    """Judge up to max_per_run sessions. None when another run holds the lock."""
    now = now or datetime.now(timezone.utc)
    fd = os.open(store.with_suffix(".lock"), os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, "a") as handle:
        try: fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError: return None
        judged = load(store); count = 0
        blank = [s["session_id"] for s in snapshot["sessions"] if empty(s) and s["session_id"] in judged]
        if blank:  # scores stored before empty sessions were skipped
            for ident in blank: del judged[ident]
            save(store, judged)
        for session in pending(snapshot, judged, now, cfg)[:cfg.max_per_run]:
            found = paths.get(session["session_id"])
            if not found: continue
            launched = [s for s in snapshot["sessions"] if s.get("launched_by") == session["session_id"]]
            try: body = digest(found[0], found[1], cfg.digest_chars)
            except OSError: continue
            result = valid(runner(prompt(cfg) + facts(session, launched) + "\n" + body, cfg))
            if result is None: continue
            judged[session["session_id"]] = {**result, "last_event_at": session["last_event_at"], "judged_at": iso(now), "model": cfg.model}
            save(store, judged); count += 1
        return count
