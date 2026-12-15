"""Read-only adapter for Claude Code transcripts, not a stable runtime API.

Source: ~/.claude/projects/<workspace-slug>[-<worktree>]/<session>.jsonl and
<session>/subagents/agent-<id>.jsonl. Record types, tool names, stop reasons,
ids, timestamps, the session title, a short detail per step (tool target or the
first line of an assistant message) and the agent's own plan are read
(lib/office/plan.py). Owner prompts and tool outputs are never read
(docs/design/office-attention-radar.md §3).
"""
from __future__ import annotations

from datetime import datetime, timedelta
import json
from pathlib import Path
import re
from typing import NamedTuple

from lib.office import plan
from lib.office.attention import INPUT_TOOLS, timestamp, tool_kind
from lib.schema import OfficeCfg

SLUG = re.compile(r"[^A-Za-z0-9]")
SKILL = re.compile(r"^[a-z0-9][a-z0-9:-]{0,63}$")
AGENT_FILE = re.compile(r"^agent-([a-z0-9]{1,40})\.jsonl$")
TOOL_RESULT_ID = re.compile(rb'"tool_use_id"\s*:\s*"([A-Za-z0-9_\-]{1,80})"')
IGNORED_GIANT = (b'"type":"api-request-blob"', b'"type":"file-history-snapshot"', b'"type":"attachment"', b'"type":"api-request"')
INTERRUPT_MARK = "[Request interrupted by user"
# Model ids such as claude-opus-5-5 or gpt-6.2-sol; "<synthetic>" placeholders are rejected.
MODEL = re.compile(r"^[a-z0-9][a-z0-9.\-]{0,63}$")
META_MAX_BYTES = 65536
AGENT_TYPE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9:_-]{0,63}$")  # built-ins are capitalised (Explore, Plan)


class Event(NamedTuple):
    """One normalized observation. `state` None keeps the current state."""
    label: str
    state: str | None
    outcome: str | None = None
    tool: str | None = None
    opens: str | None = None    # call id this event opens (tool call or input request)
    closes: str | None = None   # call id this event resolves
    pending: bool = False       # opens a tool call that may block on approval
    skill: str | None = None
    detail: str | None = None   # short human-readable target: file, command, query, first line of a message (lib/office/plan.py)


def workspace_slug(workspace: Path) -> str:
    return SLUG.sub("-", str(workspace))


def _uuid(text: str) -> bool:
    return bool(re.fullmatch(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", text))


def candidates(projects: Path, workspace: Path, now: datetime, cfg: OfficeCfg) -> tuple[list[tuple[str, Path, str | None]], bool]:
    """Return ([(cache_key, path, parent_session_id)], limited).

    Directory names are a prefix filter only; the cwd recorded inside each file
    decides membership (a sibling such as `<workspace>-other` is rejected there).
    Subagents inside the history window are returned for their parent's tree;
    the monitor puts only fresh ones in the room. Sessions and subagents each
    have their own `max_candidates` budget so delegates never crowd out sessions.
    """
    if not projects.is_dir(): raise FileNotFoundError("source_unavailable")
    slug = workspace_slug(workspace)
    oldest = (now - timedelta(days=cfg.history_days)).timestamp()
    found: list[tuple[float, str, Path, str | None]] = []
    agents: list[tuple[float, str, Path, str | None]] = []
    limited = False
    for folder in projects.iterdir():
        if folder.is_symlink() or not folder.is_dir(): continue
        if folder.name != slug and not folder.name.startswith(slug + "-"): continue
        for entry in folder.iterdir():
            if entry.is_symlink(): continue
            if entry.suffix == ".jsonl" and _uuid(entry.stem):
                mtime = entry.stat().st_mtime
                if mtime < oldest: continue
                if len(found) >= cfg.max_candidates: limited = True; continue
                found.append((mtime, f"claude:{folder.name}/{entry.name}", entry, None))
            elif entry.is_dir() and _uuid(entry.name) and (entry / "subagents").is_dir():
                for agent in (entry / "subagents").iterdir():
                    if agent.is_symlink() or not AGENT_FILE.match(agent.name): continue
                    mtime = agent.stat().st_mtime
                    if mtime < oldest: continue
                    if len(agents) >= cfg.max_candidates: limited = True; break
                    agents.append((mtime, f"claude:{folder.name}/{entry.name}/{agent.name}", agent, entry.name))
    found += agents
    found.sort(key=lambda item: (item[0], item[1]), reverse=True)
    return [(key, path, parent) for _, key, path, parent in found], limited


def session_identity(path: Path, parent: str | None) -> str:
    if parent:
        match = AGENT_FILE.match(path.name)
        if not match: raise ValueError("unsupported_metadata")
        return f"{parent}:{match.group(1)}"
    return path.stem


def metadata(path: Path, parent: str | None, workspace: Path, cfg: OfficeCfg) -> dict | None:
    """Find the first record with a cwd; reject files outside the workspace."""
    read = 0
    with path.open("rb") as stream:
        for raw in stream:
            read += len(raw)
            if read > cfg.max_read_bytes: break
            if len(raw) > cfg.max_record_bytes or b'"cwd"' not in raw: continue
            try: record = json.loads(raw)
            except (ValueError, UnicodeError): continue
            if not isinstance(record, dict) or not isinstance(record.get("cwd"), str): continue
            try:
                if not Path(record["cwd"]).resolve().is_relative_to(workspace): return None
            except (OSError, ValueError): return None
            date = timestamp(record.get("timestamp"))
            from lib.office.attention import iso
            from lib.office.sources import repo_name
            return {"id": session_identity(path, parent), "started_at": iso(date) if date else None, "parent": parent,
                    "agent_type": agent_type(path) if parent else None, "repo": repo_name(record["cwd"])}
    return None


def agent_type(path: Path) -> str | None:
    """The subagent's configured type from its sidecar `agent-<id>.meta.json`; the free-text description is never read out."""
    meta = path.with_name(path.name[:-len(".jsonl")] + ".meta.json")
    try:
        if meta.is_symlink() or meta.stat().st_size > META_MAX_BYTES: return None
        value = json.loads(meta.read_bytes()).get("agentType")
    except (OSError, ValueError, UnicodeError, AttributeError): return None
    return value if isinstance(value, str) and AGENT_TYPE.match(value) else None


def usage(record: dict) -> tuple[str, str, dict[str, int]] | None:
    """(message id, model, token counters) of one assistant record, or None.

    Claude Code writes one record per content block and repeats the message's
    usage on each, so callers count a message id once (the monitor keeps the last).
    """
    if record.get("type") != "assistant": return None
    message = record.get("message")
    if not isinstance(message, dict): return None
    ident, model, raw = message.get("id"), message.get("model"), message.get("usage")
    if not isinstance(ident, str) or not isinstance(model, str) or not MODEL.match(model) or not isinstance(raw, dict): return None
    count = lambda source, key: source.get(key) if isinstance(source, dict) and isinstance(source.get(key), int) and source.get(key) >= 0 else 0
    written = count(raw, "cache_creation_input_tokens")
    hour = count(raw.get("cache_creation"), "ephemeral_1h_input_tokens")
    hour = min(hour, written)
    return ident[:80], model, {"input": count(raw, "input_tokens"), "output": count(raw, "output_tokens"), "cache_read": count(raw, "cache_read_input_tokens"),
                               "cache_write_5m": written - hour, "cache_write_1h": hour}


def events(record: dict) -> list[Event]:
    """Normalize one transcript record. Free text is never inspected beyond a fixed marker."""
    kind = record.get("type")
    if record.get("isMeta") is True: return []
    message = record.get("message")
    if not isinstance(message, dict): return []
    content = message.get("content")
    if kind == "user":
        if isinstance(content, str):
            return [Event("interrupted", "idle")] if content.startswith(INTERRUPT_MARK) else [Event("started", "working")]
        if not isinstance(content, list): return []
        results = [block for block in content if isinstance(block, dict) and block.get("type") == "tool_result"]
        if results:
            return [Event("tool_error" if block.get("is_error") is True else "tool_done", None, "error" if block.get("is_error") is True else "ok", closes=block.get("tool_use_id") if isinstance(block.get("tool_use_id"), str) else None) for block in results]
        texts = [block for block in content if isinstance(block, dict) and block.get("type") == "text" and isinstance(block.get("text"), str)]
        if not texts: return []
        return [Event("interrupted", "idle")] if texts[0]["text"].startswith(INTERRUPT_MARK) else [Event("started", "working")]
    if kind != "assistant" or not isinstance(content, list): return []
    skill = record.get("attributionSkill") if isinstance(record.get("attributionSkill"), str) and SKILL.match(record["attributionSkill"]) else None
    out: list[Event] = []
    for block in content:
        if not isinstance(block, dict): continue
        block_type = block.get("type")
        if block_type in {"thinking", "redacted_thinking"}: out.append(Event("thinking", "working", tool="think", skill=skill))
        elif block_type == "text": out.append(Event("message", "working", skill=skill, detail=plan.first_line(block.get("text"))))
        elif block_type == "tool_use" and isinstance(block.get("name"), str):
            name, call = block["name"], block.get("id") if isinstance(block.get("id"), str) else None
            detail = plan.tool_detail(name, block.get("input"))
            if name in INPUT_TOOLS: out.append(Event("waiting", "waiting", opens=call, skill=skill, detail=detail)); continue
            tool = tool_kind(name)
            label = {"edit": "edit", "read": "read", "command": "command", "web": "web", "agent": "agent"}.get(tool, "tool")
            out.append(Event(label, "working", tool=tool, opens=call, pending=True, skill=skill, detail=detail))
    if message.get("stop_reason") == "end_turn" and not any(event.opens for event in out):
        out.append(Event("ended", "idle", skill=skill))
    return out


def giant(prefix: bytes) -> tuple[list[Event], bool]:
    """Classify an oversized record from its first bytes without parsing it.

    Returns (events, understood). Tool results close their calls; transport
    blobs are irrelevant; anything else is a coverage gap.
    """
    if any(mark in prefix for mark in IGNORED_GIANT): return [], True
    if b'"tool_result"' in prefix:
        return [Event("tool_done", None, closes=match.decode()) for match in TOOL_RESULT_ID.findall(prefix)], True
    return [], False
