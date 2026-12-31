"""Incremental adapters for observed Codex rollouts and Claude Code transcripts.

Neither format is a stable runtime API. Free text that reaches the cache or
response: the session title (§3.2), a short detail per step and the agent's own
plan (lib/office/plan.py, §3.5), each cleaned, capped and with absolute paths
shortened. Owner prompts, tool results and reasoning are never copied.
The clients own the source records; we persist only cursors and a bounded,
rebuildable projection in private data/runtime/ai-office.
Attention zones, replay segments and waits: lib/office/attention.py.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import uuid

from lib.office import claude, plan, signals
from lib.office.attention import expand_segments, iso, timestamp, zone
from lib.office.claude import Event
from lib.office.sources import repo_name
from lib.schema import OfficeCfg

SCHEMA_VERSION = 5
CACHE_VERSION = 11
TITLE_MAX_CHARS = 120
SCRIPTED_TITLE = "Scripted Codex run"
STATES = {"working", "waiting", "idle", "completed", "error", "unknown"}
SAFE_ACTIVITIES = {
    "session": "Session discovered", "started": "Working on a turn",
    "ended": "Turn ended", "interrupted": "Turn interrupted",
    "thinking": "Thinking", "message": "Sharing progress",
    "read": "Reading project files", "edit": "Editing project files",
    "command": "Running a command", "tool": "Using tools",
    "web": "Searching the web", "agent": "Delegating to a subagent",
    "tool_done": "Tool returned", "tool_error": "A tool reported an error",
    "waiting": "Waiting for your input", "failed": "Turn reported a failure",
}
ATTENTION_LABELS = {"input": "Waiting for your input", "pending": "Tool pending: approval or long run", "failed": "Turn reported a failure"}
PROMPT_LABEL = "Waiting for your approval"
MAX_PENDING_CALLS = 16
MAX_MODELS = 8
COUNTERS = ("input", "output", "cache_read", "cache_write_5m", "cache_write_1h")
LONG = "+long"  # usage bucket suffix for requests billed at a model's long-prompt tier

SUBAGENT_KEYS = ("session_id", "agent_type", "model", "state", "attention", "started_at", "last_event_at", "usage", "cost_usd")

__all__ = ["Monitor", "board_monitor", "activity", "iso", "timestamp", "SCHEMA_VERSION"]


def clean_title(value: object) -> str | None:
    """A display-safe session title: one line, no control characters, capped; None when empty."""
    if not isinstance(value, str): return None
    text = " ".join("".join(ch if ch.isprintable() else " " for ch in value).split())
    if not text: return None
    return text if len(text) <= TITLE_MAX_CHARS else text[:TITLE_MAX_CHARS - 1].rstrip() + "…"


def claude_title(result: dict, record: dict) -> None:
    """A `/rename` custom title outranks the generated ai-title; the latest of each kind wins."""
    kind = record.get("type")
    if kind == "custom-title": title, custom = clean_title(record.get("customTitle")), True
    elif kind == "ai-title": title, custom = clean_title(record.get("aiTitle")), False
    else: return
    if title and (custom or not result.get("title_custom")):
        result["title"], result["title_custom"] = title, custom


def codex_titles(index: Path, wanted: set[str], max_bytes: int) -> dict[str, str]:
    """Codex thread names from ~/.codex/session_index.jsonl (latest line per id wins). Missing or unreadable index: no titles."""
    if not wanted or not index.is_file() or index.is_symlink(): return {}
    try:
        with index.open("rb") as stream:
            size = stream.seek(0, os.SEEK_END)
            stream.seek(max(0, size - max_bytes))
            lines = stream.read(max_bytes).splitlines()
    except OSError: return {}
    if size > max_bytes: lines = lines[1:]  # first line may be cut mid-record
    found: dict[str, str] = {}
    for raw in lines:
        try: record = json.loads(raw)
        except (ValueError, UnicodeError): continue
        if not isinstance(record, dict): continue
        ident = session_id(record.get("id"))
        title = clean_title(record.get("thread_name"))
        if ident in wanted and title: found[ident] = title
    return found


MAX_LAUNCHES = 40
LAUNCH_SLACK_SECONDS = 5
_PATH = re.compile(r"(?<![\w.~])/(?:[\w.@+-]+/)*[\w.@+-]+")


def folder_key(path: str) -> str:
    """Folders are compared by digest so the cache never holds a local path."""
    return hashlib.sha256(path.rstrip("/").encode()).hexdigest()[:24]


def launched_dirs(runtime: str, record: dict) -> list[str]:
    """Folder digests named by a shell call that runs `codex exec`; empty for any other record."""
    commands: list[str] = []
    if runtime == "claude":
        content = (record.get("message") or {}).get("content") if record.get("type") == "assistant" else None
        for block in content if isinstance(content, list) else []:
            if isinstance(block, dict) and block.get("type") == "tool_use" and isinstance(block.get("input"), dict):
                command = block["input"].get("command")
                if isinstance(command, str): commands.append(command)
    elif record.get("type") == "response_item":
        payload = record.get("payload")
        if isinstance(payload, dict) and payload.get("type") in {"function_call", "custom_tool_call", "local_shell_call"}:
            value = payload.get("input") or payload.get("arguments") or payload.get("action")
            commands.append(value if isinstance(value, str) else json.dumps(value))
    keys = {folder_key(path) for command in commands if "codex exec" in command for path in _PATH.findall(command)}
    return sorted(keys)


def note_launch(result: dict, runtime: str, raw: bytes, record: dict) -> None:
    if b"codex exec" not in raw: return
    dirs = launched_dirs(runtime, record)
    at = timestamp(record.get("timestamp"))
    if dirs and at:
        result["launches"] = (result.get("launches", []) + [{"at": iso(at), "dirs": dirs}])[-MAX_LAUNCHES:]


def launchers(entries: list[dict]) -> dict[str, str]:
    """Scripted Codex run id → the session whose latest `codex exec` call before its start named its folder."""
    calls = [(timestamp(launch["at"]), set(launch["dirs"]), entry["id"]) for entry in entries for launch in entry.get("launches", [])]
    found: dict[str, str] = {}
    for entry in entries:
        start = timestamp(entry.get("started_at"))
        if not entry.get("scripted") or not entry.get("cwd_key") or not start: continue
        limit = start + timedelta(seconds=LAUNCH_SLACK_SECONDS)
        matches = [(at, ident) for at, dirs, ident in calls if at and at <= limit and entry["cwd_key"] in dirs and ident != entry["id"]]
        if matches: found[entry["id"]] = max(matches)[1]
    return found


def session_id(value: object) -> str | None:
    try:
        return str(uuid.UUID(str(value)))
    except (ValueError, TypeError, AttributeError):
        return None


def activity(record: dict) -> tuple[str, str | None, str | None] | None:
    """Codex: return only fixed labels and supported lifecycle states; ignore free text."""
    payload = record.get("payload")
    if not isinstance(payload, dict):
        return None
    kind = payload.get("type")
    if record.get("type") == "event_msg":
        if kind == "task_started": return "started", "working", None
        if kind == "task_complete": return "ended", "idle", None
        if kind == "turn_aborted": return "interrupted", "idle", None
        if kind == "task_failed": return "failed", "error", None
        if kind != "item_completed": return None
        item = payload.get("item")
        if not isinstance(item, dict): return None
        item_type = item.get("type")
        if item_type in {"CommandExecution", "FileChange", "McpToolCall"}:
            failed = item.get("status") == "failed" or (item_type == "CommandExecution" and isinstance(item.get("exit_code"), int) and item["exit_code"] != 0)
            if failed: return "tool_error", "working", "error"
            return {"CommandExecution": "command", "FileChange": "edit", "McpToolCall": "tool"}[item_type], "working", "ok"
        return None
    if record.get("type") != "response_item": return None
    if kind == "reasoning": return "thinking", "working", None
    if kind == "message" and payload.get("role") == "assistant":
        # Final text alone is not lifecycle evidence; await task_complete.
        return "message", None if payload.get("phase") == "final_answer" else "working", None
    if kind in {"function_call", "custom_tool_call"}:
        name = payload.get("name")
        if not isinstance(name, str): return None
        name = name.split(".")[-1]
        if name == "request_user_input": return "waiting", "waiting", None
        if name in {"apply_patch", "Edit", "Write", "MultiEdit"}: return "edit", "working", None
        if name in {"Read", "Grep", "Glob"}: return "read", "working", None
        if name in {"exec_command", "Bash"}: return "command", "working", None
        if name in {"web_search", "WebSearch", "WebFetch"}: return "web", "working", None
        return "tool", "working", None
    if kind in {"function_call_output", "custom_tool_call_output"}:
        # Do not interpret arbitrary output strings as status/exit codes.
        return "tool_done", None, None
    return None


LABEL_TOOLS = {"thinking": "think", "read": "read", "edit": "edit", "command": "command", "web": "web", "agent": "agent", "tool": "other"}


def codex_events(record: dict) -> list[Event]:
    parsed = activity(record)
    if not parsed: return []
    label, state, outcome = parsed
    payload = record["payload"]
    call = payload.get("call_id") if isinstance(payload.get("call_id"), str) else None
    detail = None
    if payload.get("type") in {"function_call", "custom_tool_call"} and isinstance(payload.get("name"), str):
        detail = plan.tool_detail(payload["name"], payload.get("arguments") if payload.get("type") == "function_call" else payload.get("input"))
    elif label == "message": detail = plan.codex_message_detail(payload)
    elif payload.get("type") == "item_completed" and label == "command" and isinstance(payload.get("item"), dict): detail = plan.clean(payload["item"].get("command"))
    return [Event(label, state, outcome, tool=LABEL_TOOLS.get(label), opens=call if label == "waiting" else None, closes=call if label == "tool_done" else None, detail=detail)]


def codex_usage(record: dict) -> tuple[str | None, dict[str, int] | None]:
    """Codex: (model from turn_context, cumulative counters from token_count). Input includes cached tokens there."""
    payload = record.get("payload")
    if not isinstance(payload, dict): return None, None
    if record.get("type") == "turn_context":
        model = payload.get("model")
        return (model if isinstance(model, str) and claude.MODEL.match(model) else None), None
    if record.get("type") != "event_msg" or payload.get("type") != "token_count": return None, None
    info = payload.get("info")
    total = info.get("total_token_usage") if isinstance(info, dict) else None
    if not isinstance(total, dict): return None, None
    return None, codex_counters(total)


def codex_counters(raw: dict) -> dict[str, int]:
    count = lambda key: raw.get(key) if isinstance(raw.get(key), int) and raw.get(key) >= 0 else 0
    cached = min(count("cached_input_tokens"), count("input_tokens"))
    return {"input": count("input_tokens") - cached, "output": count("output_tokens"), "cache_read": cached,
            "cache_write_5m": count("cache_write_input_tokens"), "cache_write_1h": 0}


def usage_bucket(model, counters, price):
    if price and price.long_over and sum(counters[key] for key in COUNTERS if key != "output") > price.long_over:
        return model + LONG
    return model


def add_usage(result: dict, ident: str, model: str, counters: dict[str, int], price=None) -> None:
    """Claude: count each message id once; a repeated id replaces its earlier counters."""
    by_model: dict = result["usage"]
    name = model
    model = usage_bucket(model, counters, price)
    previous = result.get("usage_msg")
    if previous and previous[0] == ident and previous[1] in by_model:
        for key in COUNTERS: by_model[previous[1]][key] -= previous[2][key]
    if model not in by_model:
        if len(by_model) >= MAX_MODELS: return
        by_model[model] = dict.fromkeys(COUNTERS, 0)
    for key in COUNTERS: by_model[model][key] += counters[key]
    result["usage_msg"] = [ident, model, counters]
    result["model"] = name


def usage_totals(by_model: dict) -> dict | None:
    """Summed counters across models, with both cache-write lifetimes as one number; None before any usage."""
    if not by_model: return None
    total = {key: sum(c[key] for c in by_model.values()) for key in COUNTERS}
    return {"input": total["input"], "output": total["output"], "cache_read": total["cache_read"], "cache_write": total["cache_write_5m"] + total["cache_write_1h"]}


def usage_cost(by_model: dict, prices: dict, digits: int = 4) -> float | None:
    """Estimated list-price USD; None when any model with tokens has no configured price."""
    if not by_model: return None
    cost = 0.0
    for model, counters in by_model.items():
        if not any(counters.values()): continue
        price = prices.get(model.removesuffix(LONG))
        if price is None: return None
        factor = price.long_multiplier if model.endswith(LONG) else 1
        cost += factor * sum(counters[key] * getattr(price, key) for key in COUNTERS) / 1_000_000
    return round(cost, digits)


def phase_of(state: str, pending: list) -> str:
    if state == "waiting": return "input"
    if state == "idle": return "ended"
    if state == "error": return "failed"
    if state == "working": return "pending" if pending else "active"
    return "unknown"


class Monitor:
    def __init__(self, source: Path, workspace: Path, cache_dir: Path, cfg: OfficeCfg, claude_source: Path | None = None, signals_dir: Path | None = None, *, include_request_costs: bool = False):
        self.source = source.resolve()
        self.workspace = workspace.resolve()
        self.cache_dir = cache_dir
        self.cfg = cfg
        self.include_request_costs = include_request_costs
        self.claude_source = claude_source.resolve() if claude_source and cfg.claude_enabled else None
        # Hook signals live beside the live cache unless a scan names them explicitly.
        self.signals_dir = signals_dir if signals_dir is not None else cache_dir

    def _signals(self) -> dict[str, dict]:
        if not self.claude_source: return {}
        try: return signals.load(self.signals_dir)
        except OSError: return {}

    @staticmethod
    def with_signals(entry: dict, found: dict[str, dict]) -> tuple[list[dict], bool]:
        """Claude change points with exact prompt waits merged, and whether the session is hooked."""
        if entry["runtime"] != "claude" or entry["parent"]: return entry["segments"], False
        signal = found.get(entry["id"])
        if not signal: return entry["segments"], False
        return signals.merge(entry["segments"], signal["prompts"]), signal["hooked"]

    def _codex_paths(self, now: datetime) -> tuple[list[tuple[str, Path, str | None]], bool]:
        if not self.source.is_dir(): raise FileNotFoundError("source_unavailable")
        paths: list[Path] = []
        limited = False
        # Local Codex date folders can be one UTC day ahead near midnight.
        for day in range(-1, self.cfg.history_days):
            date = now - timedelta(days=day)
            folder = self.source / date.strftime("%Y/%m/%d")
            if not folder.exists(): continue
            for entry in folder.iterdir():
                if entry.suffix != ".jsonl" or entry.is_symlink(): continue
                if len(paths) >= self.cfg.max_candidates:
                    limited = True; break
                paths.append(entry)
            if limited: break
        ordered = sorted(paths, key=lambda p: (p.stat().st_mtime_ns, p.name), reverse=True)
        return [(f"codex:{p.name}", p, None) for p in ordered], limited

    def _codex_metadata(self, path: Path) -> dict | None:
        with path.open("rb") as stream:
            raw = stream.readline(self.cfg.max_record_bytes + 1)
        if len(raw) > self.cfg.max_record_bytes or not raw.endswith(b"\n"):
            raise ValueError("unsupported_metadata")
        try: record = json.loads(raw)
        except (ValueError, UnicodeError): raise ValueError("unsupported_metadata") from None
        if not isinstance(record, dict): raise ValueError("unsupported_metadata")
        payload = record.get("payload", {})
        if record.get("type") != "session_meta" or not isinstance(payload, dict): raise ValueError("unsupported_metadata")
        ident = session_id(payload.get("id"))
        cwd = payload.get("cwd")
        if not ident or not isinstance(cwd, str): raise ValueError("unsupported_metadata")
        # Exact workspace and child directories only, never a sibling prefix.
        try:
            if not Path(cwd).resolve().is_relative_to(self.workspace): return None
        except (OSError, ValueError): return None
        date = timestamp(record.get("timestamp")) or timestamp(payload.get("timestamp"))
        # `codex exec` runs never get a thread name; a fixed label keeps them apart from untitled chats.
        scripted = payload.get("source") == "exec"
        return {"id": ident, "started_at": iso(date) if date else None, "parent": None, "agent_type": None, "scripted": scripted,
                "cwd_key": folder_key(cwd) if scripted else None, "repo": repo_name(cwd)}

    def _apply(self, result: dict, event: Event, date: datetime, start: int, identity: str) -> None:
        state = event.state
        pending: list = result["pending_calls"]
        if event.label == "waiting": result["waiting_call"] = event.opens
        if event.pending and event.opens and event.opens not in pending: pending.append(event.opens)
        del pending[:-MAX_PENDING_CALLS]
        if event.closes:
            if result.get("waiting_call") and result["waiting_call"] == event.closes:
                state = "working"; result["waiting_call"] = None
            if event.closes in pending: pending.remove(event.closes)
        if event.label in {"started", "ended", "interrupted", "failed"}:
            result["waiting_call"] = None; pending.clear()
        # A final message/tool result must not undo a known end or input wait.
        if state is not None: result["state"] = state
        if state is not None or result["state"] not in {"idle", "waiting", "error"}:
            result["activity"] = event.label
        if event.tool: result["tool"] = event.tool
        if event.skill: result["skill"] = event.skill
        result["last_event_at"] = iso(date)
        if event.outcome is not None: result["last_tool_outcome"] = event.outcome
        phase = phase_of(result["state"], pending)
        if phase in {"input", "ended", "failed"}: result["tool"] = None
        segments = result["segments"]
        if not segments or segments[-1]["phase"] != phase or segments[-1]["tool"] != result["tool"]:
            if not segments or segments[-1]["phase"] != phase: result["phase_since"] = iso(date)
            segments.append({"at": iso(date), "phase": phase, "tool": result["tool"]})
            del segments[:-self.cfg.max_segments]
        event_id = hashlib.sha256(f"{identity}:{start}:{iso(date)}:{event.label}".encode()).hexdigest()[:24]
        result["events"] = (result["events"] + [{"id": event_id, "at": iso(date), "kind": event.label, "label": SAFE_ACTIVITIES[event.label], "detail": event.detail}])[-self.cfg.recent_events:]
        if event.detail and event.label not in {"tool_done", "tool_error"}: result["detail"] = event.detail

    def _remember_request(self, result: dict, record: dict, key: str, model: str, counters: dict, kind: str) -> None:
        at = timestamp(record.get("timestamp"))
        if not at or not any(counters.values()): return
        requests = result["requests"]
        at = requests.get(key, {}).get("at") or iso(at)
        bucket = usage_bucket(model, counters, self.cfg.prices.get(model)) if kind == "request" else model
        requests[key] = {"at": at, "bucket": bucket, "tokens": counters, "kind": kind}
        if len(requests) > self.cfg.max_segments:
            del requests[next(iter(requests))]
            result["older_requests"] = True

    def _usage(self, runtime: str, result: dict, record: dict) -> None:
        if runtime == "claude":
            found = claude.usage(record)
            if found:
                ident, model, counters = found
                add_usage(result, *found, self.cfg.prices.get(model))
                if self.include_request_costs:
                    self._remember_request(result, record, ident, model, counters, "request")
            return
        model, total = codex_usage(record)
        if model: result["model"] = model
        if not total: return
        if self.include_request_costs:
            previous = next(iter(result["usage"].values()), None)
            delta = {key: total[key] - previous[key] for key in COUNTERS} if previous else total
            if any(delta.values()) and all(value >= 0 for value in delta.values()):
                last = record["payload"]["info"].get("last_token_usage")
                request = codex_counters(last) if isinstance(last, dict) else None
                if not (request and any(request.values()) and all(request[key] <= delta[key] for key in COUNTERS)):
                    request = None
                if request:
                    delta = {key: delta[key] - request[key] for key in COUNTERS}
                # The first cumulative sample can include inherited history; only its explicit
                # last request is attributable. Deltas after that can include several requests.
                for kind, counters in [("update", delta if previous else None), ("request", request)]:
                    if counters and any(counters.values()):
                        self._remember_request(result, record, str(result["request_sequence"]), result["model"] or "unknown", counters, kind)
                        result["request_sequence"] += 1
        result["usage"] = {result["model"] or "unknown": total}

    def _scan_skipped(self, runtime: str, result: dict, stream, start: int, end: int) -> None:
        """Usage and title from [start, end) without touching lifecycle state. Oversized records are passed over."""
        stream.seek(start)
        if result.get("skipping"):
            stream.readline()  # finish the partial record a previous read stopped inside
        while stream.tell() < end:
            raw = stream.readline(self.cfg.max_record_bytes + 1)
            if not raw: break
            if not raw.endswith(b"\n"):
                while raw and not raw.endswith(b"\n"): raw = stream.readline(self.cfg.max_record_bytes + 1)
                continue
            if b'"usage"' not in raw and b'title"' not in raw and b'"token_count"' not in raw and b'"turn_context"' not in raw and b"codex exec" not in raw and not any(m in raw for m in plan.PLAN_MARKS): continue
            try: record = json.loads(raw)
            except (ValueError, UnicodeError): continue
            if not isinstance(record, dict): continue
            self._usage(runtime, result, record)
            if runtime == "claude": claude_title(result, record)
            note_launch(result, runtime, raw, record)
            plan.note(result, runtime, raw, record, record.get("timestamp") if isinstance(record.get("timestamp"), str) else None)

    def _read(self, runtime: str, path: Path, prior: dict | None, parent: str | None = None) -> dict | None:
        if not isinstance(prior, dict): prior = None
        stat = path.stat()
        identity = f"{stat.st_dev}:{stat.st_ino}"
        # Prefix digest catches replacement/rewrite even when inode/length match.
        prefix_bytes = prior.get("prefix_bytes", 0) if prior else 0
        prefix_bytes = prefix_bytes if isinstance(prefix_bytes, int) and 0 < prefix_bytes <= stat.st_size else min(stat.st_size, 4096)
        with path.open("rb") as stream:
            prefix = hashlib.sha256(stream.read(prefix_bytes)).hexdigest()
        valid = prior and prior.get("identity") == identity and prior.get("prefix") == prefix and prior.get("offset", 0) <= stat.st_size
        if valid and self.include_request_costs and "requests" not in prior: valid = False
        if valid and prior.get("anchor"):
            with path.open("rb") as stream:
                stream.seek(max(0, prior["offset"] - 128))
                valid = hashlib.sha256(stream.read(min(128, prior["offset"]))).hexdigest() == prior["anchor"]
        if valid:
            result = prior
        else:
            meta = self._codex_metadata(path) if runtime == "codex" else claude.metadata(path, parent, self.workspace, self.cfg)
            if meta is None: return None
            result = {"identity": identity, "prefix": prefix, "prefix_bytes": prefix_bytes, "offset": 0, "id": meta["id"], "parent": meta["parent"], "runtime": runtime,
                      "started_at": meta["started_at"], "last_event_at": None, "state": "unknown", "activity": "session", "events": [], "coverage_gap": False,
                      "last_tool_outcome": None, "waiting_call": None, "pending_calls": [], "tool": None, "skill": None, "segments": [], "phase_since": None,
                      "agent_type": meta["agent_type"], "model": None, "usage": {}, "usage_msg": None, "title": None, "title_custom": False, "scripted": meta.get("scripted", False),
                      "cwd_key": meta.get("cwd_key"), "launches": [], "repo": meta.get("repo"), "plan": None, "detail": None}
        if self.include_request_costs and "requests" not in result:
            result.update(requests={}, request_sequence=0, older_requests=False)
        parse = codex_events if runtime == "codex" else claude.events
        offset = result["offset"]
        if stat.st_size == offset: return result
        with path.open("rb") as stream:
            skip_first = result.pop("skipping", False)
            if stat.st_size - offset > self.cfg.max_read_bytes:
                # State reads only the tail, but cost and title need every record: scan the skipped head for those alone.
                self._scan_skipped(runtime, result, stream, offset, stat.st_size - self.cfg.max_read_bytes)
                offset = stat.st_size - self.cfg.max_read_bytes
                skip_first = True
                result["coverage_gap"] = True
                result["state"] = "unknown"
                result["pending_calls"] = []; result["waiting_call"] = None
            stream.seek(offset)
            block = stream.read(min(stat.st_size - offset, self.cfg.max_read_bytes))
            for raw in block.splitlines(keepends=True):
                start = offset
                offset += len(raw)
                if skip_first:
                    result["offset"] = offset
                    result["skipping"] = not raw.endswith(b"\n")
                    skip_first = False
                    continue
                if not raw.endswith(b"\n"):
                    if len(raw) > self.cfg.max_record_bytes:
                        # No parse of giant/partial records, even when they contain images.
                        result["coverage_gap"] = True
                        result["offset"] = offset
                        result["skipping"] = True
                    break
                result["offset"] = offset
                if len(raw) > self.cfg.max_record_bytes:
                    # Claude stores tool output inline; classify from the first bytes only.
                    understood = False
                    if runtime == "claude":
                        found, understood = claude.giant(raw[:8192])
                        previous = timestamp(result["last_event_at"])
                        if previous: [self._apply(result, event, previous, start, identity) for event in found]
                    if not understood: result["coverage_gap"] = True
                    continue
                try: record = json.loads(raw)
                except (ValueError, UnicodeError):
                    result["coverage_gap"] = True; continue
                if not isinstance(record, dict):
                    result["coverage_gap"] = True; continue
                self._usage(runtime, result, record)
                if runtime == "claude": claude_title(result, record)
                note_launch(result, runtime, raw, record)
                plan.note(result, runtime, raw, record, record.get("timestamp") if isinstance(record.get("timestamp"), str) else None)
                found = parse(record)
                if not found: continue
                date = timestamp(record.get("timestamp"))
                if date is None:
                    result["coverage_gap"] = True; continue
                previous = timestamp(result["last_event_at"])
                if previous and date < previous: continue
                for event in found: self._apply(result, event, date, start, identity)
        with path.open("rb") as stream:
            stream.seek(max(0, result["offset"] - 128))
            result["anchor"] = hashlib.sha256(stream.read(min(128, result["offset"]))).hexdigest()
        return result

    def snapshot(self, now: datetime | None = None) -> dict:
        now = now or datetime.now(timezone.utc)
        # Resolve only our private path; refuse public/symlink cache redirects.
        if self.cache_dir.is_symlink(): raise ValueError("unsafe_cache_path")
        self.cache_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
        os.chmod(self.cache_dir, 0o700)
        lock = self.cache_dir / ".lock"
        fd = os.open(lock, os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
        with os.fdopen(fd, "a") as handle:
            fcntl.flock(handle, fcntl.LOCK_EX)
            return self._snapshot_locked(now)

    def _candidates(self, now: datetime, warnings: set) -> tuple[list[tuple[str, str, Path, str | None]], dict]:
        coverage = {"codex": "unavailable", "claude": "unavailable" if self.claude_source else "disabled"}
        found: list[tuple[float, str, str, Path, str | None]] = []
        try:
            paths, limited = self._codex_paths(now)
            coverage["codex"] = "connected"
            if limited: warnings.add("candidate_limit")
            found += [(p.stat().st_mtime, "codex", key, p, parent) for key, p, parent in paths]
        except FileNotFoundError: pass
        if self.claude_source:
            try:
                paths, limited = claude.candidates(self.claude_source, self.workspace, now, self.cfg)
                coverage["claude"] = "connected"
                if limited: warnings.add("candidate_limit")
                found += [(p.stat().st_mtime, "claude", key, p, parent) for key, p, parent in paths]
            except FileNotFoundError: pass
        if "connected" not in coverage.values(): raise FileNotFoundError("source_unavailable")
        if "unavailable" in coverage.values(): warnings.add("source_missing")
        found.sort(key=lambda item: (item[0], item[2]), reverse=True)
        return [(runtime, key, p, parent) for _, runtime, key, p, parent in found], coverage

    def _session(self, entry: dict, now: datetime, warnings: set, found: dict[str, dict] | None = None, titles: dict[str, str] | None = None, callers: dict[str, str] | None = None) -> dict:
        last = timestamp(entry["last_event_at"])
        state = entry["state"]
        phase = phase_of(state, entry["pending_calls"])
        phase_since = timestamp(entry["phase_since"])
        segments, exact = self.with_signals(entry, found or {})
        prompted = segments is not entry["segments"] and segments and segments[-1]["phase"] == "input" and phase in {"active", "pending"}
        if prompted:
            # An exact permission prompt with no transcript evidence after it.
            phase, state, phase_since = "input", "waiting", timestamp(segments[-1]["at"])
            last = max(filter(None, [last, phase_since]))
        stale = last is None or (now - last).total_seconds() > self.cfg.stale_after_seconds
        if last and last > now + timedelta(seconds=self.cfg.stale_after_seconds):
            stale = True; warnings.add("source_clock_ahead")
        if entry["coverage_gap"]: warnings.add("history_partial")
        attention, since = zone(phase, phase_since, now, self.cfg, stale, exact)
        # Historical ended turns remain historical facts. An active/waiting
        # state without fresh evidence cannot promise a running process.
        if stale and state in {"working", "waiting", "unknown"}: state = "unknown"
        if attention == "needs_you": label = PROMPT_LABEL if prompted else ATTENTION_LABELS[phase]
        elif state == "unknown": label = "No recent observation"
        else: label = SAFE_ACTIVITIES[entry["activity"]]
        title = entry.get("title") or (titles or {}).get(entry["id"]) or (SCRIPTED_TITLE if entry.get("scripted") else None)
        session = {"session_id": entry["id"], "parent_session_id": entry["parent"], "title": title, "repo": entry.get("repo"), "launched_by": (callers or {}).get(entry["id"]), "runtime": entry["runtime"], "role_ids": [entry["skill"]] if entry["skill"] else [],
                "state": state, "evidence": "local_transcript", "started_at": entry["started_at"], "last_event_at": entry["last_event_at"], "activity_label": label,
                "last_tool_outcome": entry["last_tool_outcome"], "coverage": "partial" if entry["coverage_gap"] else "observed", "events": entry["events"], "artifact_refs": [],
                "attention": attention, "attention_since": iso(since) if since else None, "tool": entry["tool"] if attention == "working" else None,
                "segments": expand_segments(segments, now, self.cfg, exact), "model": entry["model"], "agent_type": entry["agent_type"],
                "usage": usage_totals(entry["usage"]), "cost_usd": usage_cost(entry["usage"], self.cfg.prices), "subagents": [],
                "detail": entry.get("detail") if attention in {"working", "needs_you"} else None, "plan": plan.public(entry.get("plan"))}
        if self.include_request_costs:
            requests = sorted(entry["requests"].values(), key=lambda item: item["at"])
            session["request_costs"] = {
                "older": entry["older_requests"],
                "steps": [{"at": item["at"], "model": item["bucket"].removesuffix(LONG), "kind": item["kind"],
                           "cost_usd": usage_cost({item["bucket"]: item["tokens"]}, self.cfg.prices, digits=6)}
                          for item in requests],
            }
        return session

    def _snapshot_locked(self, now: datetime) -> dict:
        target = self.cache_dir / "projection.json"
        cache = {}
        if target.is_symlink(): raise ValueError("unsafe_cache_path")
        try:
            raw = json.loads(target.read_text())
            if isinstance(raw, dict) and raw.get("schema_version") == CACHE_VERSION:
                cache = raw.get("files", {})
                if not isinstance(cache, dict): cache = {}
        except (FileNotFoundError, ValueError): pass
        files = {}; warnings: set = set(); seen_ids = set(); hidden: set = set()
        self.paths: dict[str, tuple[str, Path]] = {}  # session id -> source, for the board judge
        candidates, coverage = self._candidates(now, warnings)
        # Subagents older than the review window stay out of the room but still feed their parent's tree.
        fresh = (now - timedelta(seconds=self.cfg.review_window_seconds)).timestamp()
        for runtime, key, path, parent in candidates:
            try:
                tree_only = parent is not None and path.stat().st_mtime < fresh
                if not tree_only and len(files) - len(hidden) >= self.cfg.max_sessions:
                    warnings.add("session_limit"); continue
                entry = self._read(runtime, path, cache.get(key), parent)
                if entry:
                    if entry["id"] in seen_ids:
                        warnings.add("duplicate_session"); continue
                    seen_ids.add(entry["id"])
                    files[key] = entry
                    self.paths[entry["id"]] = (runtime, path)
                    if tree_only: hidden.add(key)
            except (OSError, ValueError, TypeError, KeyError): warnings.add("record_unavailable")
        found = self._signals()
        titles = codex_titles(self.source.parent / "session_index.jsonl", {e["id"] for e in files.values() if e["runtime"] == "codex"}, self.cfg.max_read_bytes)
        callers = launchers(list(files.values()))
        built = {key: self._session(entry, now, warnings if key not in hidden else set(), found, titles, callers) for key, entry in files.items()}
        sessions = [session for key, session in built.items() if key not in hidden]
        by_id = {session["session_id"]: session for session in sessions}
        for session in sorted(built.values(), key=lambda s: (s["started_at"] or "", s["session_id"])):
            parent = by_id.get(session["parent_session_id"] or "")
            if parent is not None: parent["subagents"].append({key: session[key] for key in SUBAGENT_KEYS})
        sessions.sort(key=lambda s: (s["last_event_at"] or "", s["session_id"]), reverse=True)
        output = {"schema_version": SCHEMA_VERSION, "source_status": "partial" if warnings else "connected", "source": "local_transcripts", "source_coverage": coverage,
                  "observed_at": iso(now), "poll_interval_ms": self.cfg.poll_interval_ms, "stale_after_seconds": self.cfg.stale_after_seconds, "warnings": sorted(warnings), "sessions": sessions}
        data = {"schema_version": CACHE_VERSION, "files": files}
        # One locked writer, atomic replacement; never persist raw records.
        temp = target.with_suffix(".tmp")
        if temp.is_symlink(): raise ValueError("unsafe_cache_path")
        out_fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | os.O_NOFOLLOW, 0o600)
        with os.fdopen(out_fd, "w") as out:
            json.dump(data, out, separators=(",", ":")); out.flush(); os.fsync(out.fileno())
        os.replace(temp, target)
        return output

    def raw_entries(self, now: datetime) -> list[dict]:
        """Full-history change points for the wait metric; bypasses the live cache."""
        warnings: set = set()
        candidates, _ = self._candidates(now, warnings)
        found = self._signals()
        out = []
        for runtime, _key, path, parent in candidates:
            if parent: continue  # the parent session carries the human wait
            try:
                entry = self._read(runtime, path, None, parent)
                if entry:
                    entry["segments"], _ = self.with_signals(entry, found)
                    out.append(entry)
            except (OSError, ValueError, TypeError, KeyError): continue
        return out


def board_monitor(source: Path, cache_dir: Path, cfg: OfficeCfg, claude_source: Path | None) -> Monitor:
    """The /board view: every repo under home with its own projection and session cap; hook signals stay shared."""
    from lib.office.sources import all_repos
    wide = cfg.model_copy(update={"max_sessions": cfg.board_max_sessions})
    return Monitor(source, all_repos(), cache_dir / "all", wide, claude_source, signals_dir=cache_dir, include_request_costs=True)
