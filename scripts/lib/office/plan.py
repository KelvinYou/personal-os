"""Step details and agent plans for the agent board (docs/design/office-attention-radar.md §3.5).

Owner decision 2026-12-15: the board shows what each agent is doing, so a short
detail per step (file, command, query, first line of an assistant message) and
the agent's own plan are read from tool inputs. Owner prompts and tool outputs
stay unread. Absolute paths are shortened to their last two parts.

Plan sources, latest write wins:
- Claude Code `TodoWrite` (whole list), `TaskCreate` / `TaskUpdate` (one task)
- claude-mem `work_state_write` (one item of a named list; fields may arrive as a JSON string)
- Codex `update_plan` (whole list)
"""
from __future__ import annotations

import json
import re

DETAIL_MAX_CHARS = 140
STEP_MAX_CHARS = 160
MAX_STEPS = 40
STATUSES = {"pending": "pending", "todo": "pending", "in_progress": "doing", "doing": "doing",
            "completed": "done", "done": "done", "dropped": "dropped", "cancelled": "dropped", "deleted": "dropped"}
_ABS = re.compile(r"(?<![\w.~:/])(?:~/|/)(?:[\w.@+-]+/)*?([\w.@+-]+/)?([\w.@+-]+)(?![\w.@+-]|/)")
_PATCH_FILE = re.compile(r"^\*\*\* (?:Update|Add|Delete) File: (.+)$", re.M)
PLAN_MARKS = (b"TodoWrite", b"TaskCreate", b"TaskUpdate", b"work_state_write", b"update_plan")


def clean(value: object, cap: int = DETAIL_MAX_CHARS) -> str | None:
    """One display line: control characters removed, absolute paths shortened, capped; None when empty."""
    if not isinstance(value, str): return None
    text = " ".join("".join(ch if ch.isprintable() else " " for ch in value).split())
    text = _ABS.sub(lambda m: (m.group(1) or "") + m.group(2), text)
    if not text: return None
    return text if len(text) <= cap else text[:cap - 1].rstrip() + "…"


def first_line(value: object) -> str | None:
    if not isinstance(value, str): return None
    for line in value.splitlines():
        line = line.strip().lstrip("#*->` ").strip()
        if line: return clean(line)
    return None


def _args(value: object) -> dict:
    if isinstance(value, dict): return value
    if isinstance(value, str):
        try:
            parsed = json.loads(value)
            return parsed if isinstance(parsed, dict) else {}
        except ValueError: return {}
    return {}


def _short_path(value: object) -> str | None:
    if not isinstance(value, str) or not value: return None
    parts = [p for p in value.rstrip("/").split("/") if p]
    return clean("/".join(parts[-2:])) if parts else None


def tool_detail(name: str, raw: object) -> str | None:
    """What a tool call is aimed at, in a few words. Unknown tools show their own name."""
    args = _args(raw)
    short = name.split("__")[-1] if name.startswith("mcp__") else name.split(".")[-1]
    if short in {"Read", "Edit", "Write", "MultiEdit", "NotebookEdit"}:
        return _short_path(args.get("file_path") or args.get("notebook_path"))
    if short in {"Grep", "Glob"}: return clean(args.get("pattern"))
    if short == "Bash": return clean(args.get("description")) or clean(args.get("command"))
    if short in {"exec_command", "shell", "local_shell"}:
        command = args.get("cmd") or args.get("command")
        if isinstance(command, list): command = " ".join(str(part) for part in command)
        return clean(command)
    if short == "apply_patch":
        text = raw if isinstance(raw, str) else args.get("input")
        files = _PATCH_FILE.findall(text) if isinstance(text, str) else []
        return clean(", ".join(filter(None, (_short_path(f) for f in files)))) if files else None
    if short == "WebSearch" or short == "web_search": return clean(args.get("query"))
    if short == "WebFetch": return clean(args.get("url"))
    if short in {"Agent", "Task", "spawn_agent"}: return clean(args.get("description") or args.get("task_name") or args.get("subagent_type") or args.get("agent_type"))
    if short == "Skill": return clean(args.get("skill"))
    if short in {"AskUserQuestion", "request_user_input"}:
        questions = args.get("questions")
        if isinstance(questions, list) and questions and isinstance(questions[0], dict): return clean(questions[0].get("question"))
        return clean(args.get("question") or args.get("prompt"))
    if short == "ExitPlanMode": return "Plan ready for approval"
    if short in {"TodoWrite", "TaskCreate", "TaskUpdate", "work_state_write", "update_plan"}: return "Updated the plan"
    if name.startswith("mcp__"):
        server = name.split("__")[1] if name.count("__") >= 2 else ""
        return clean(f"{server.replace('plugin_', '')} · {short}")
    return clean(short)


def _status(value: object) -> str:
    return STATUSES.get(value, "pending") if isinstance(value, str) else "pending"


def _new(title: str | None, at: str | None) -> dict:
    return {"title": clean(title, 80), "steps": [], "updated_at": at, "closed": False}


def _upsert(plan: dict, text: str | None, status: str) -> None:
    if not text: return
    for step in plan["steps"]:
        if step["text"] == text: step["status"] = status; return
    if len(plan["steps"]) < MAX_STEPS: plan["steps"].append({"text": text, "status": status})


def apply(result: dict, name: str, raw: object, at: str | None) -> None:
    """Fold one plan tool call into result["plan"]."""
    short = name.split("__")[-1] if name.startswith("mcp__") else name.split(".")[-1]
    args = _args(raw)
    plan = result.get("plan")
    if short == "TodoWrite":
        todos = args.get("todos") if isinstance(args.get("todos"), list) else []
        fresh = _new(None, at)
        for todo in todos[:MAX_STEPS]:
            if isinstance(todo, dict):
                status = _status(todo.get("status"))
                text = clean(todo.get("activeForm") if status == "doing" and todo.get("activeForm") else todo.get("content"), STEP_MAX_CHARS)
                if text: fresh["steps"].append({"text": text, "status": status})
        result["plan"] = fresh
    elif short == "update_plan":
        items = args.get("plan") if isinstance(args.get("plan"), list) else []
        fresh = _new(None, at)
        fresh["note"] = clean(args.get("explanation"), STEP_MAX_CHARS)
        for item in items[:MAX_STEPS]:
            if isinstance(item, dict):
                text = clean(item.get("step"), STEP_MAX_CHARS)
                if text: fresh["steps"].append({"text": text, "status": _status(item.get("status"))})
        result["plan"] = fresh
    elif short == "TaskCreate":
        if not plan or plan.get("source") != "task": plan = _new(None, at); plan["source"] = "task"
        _upsert(plan, clean(args.get("subject") or args.get("description"), STEP_MAX_CHARS), "pending")
        plan["updated_at"] = at; result["plan"] = plan
    elif short == "TaskUpdate":
        if not plan or plan.get("source") != "task": return
        ident = str(args.get("taskId") or args.get("id") or "")
        index = int(ident) - 1 if ident.isdigit() else -1
        if 0 <= index < len(plan["steps"]):
            if args.get("status"): plan["steps"][index]["status"] = _status(args.get("status"))
            subject = clean(args.get("subject"), STEP_MAX_CHARS)
            if subject: plan["steps"][index]["text"] = subject
            plan["updated_at"] = at
    elif short == "work_state_write":
        title = args.get("list") if isinstance(args.get("list"), str) else None
        fields = _args(args.get("fields"))
        if not title: return
        if not plan or plan.get("source") != "list" or plan.get("list") != title:
            if "task" not in fields: return
            plan = _new(title, at); plan["source"] = "list"; plan["list"] = title
        task = clean(fields.get("task"), STEP_MAX_CHARS)
        if task: _upsert(plan, task, _status(fields.get("status")))
        elif fields.get("status") == "done": plan["closed"] = True
        plan["updated_at"] = at; result["plan"] = plan


def tool_calls(runtime: str, record: dict) -> list[tuple[str, object]]:
    """(tool name, raw input) pairs in one record."""
    if runtime == "claude":
        message = record.get("message") if record.get("type") == "assistant" else None
        content = message.get("content") if isinstance(message, dict) else None
        return [(b["name"], b.get("input")) for b in content if isinstance(b, dict) and b.get("type") == "tool_use" and isinstance(b.get("name"), str)] if isinstance(content, list) else []
    payload = record.get("payload") if record.get("type") == "response_item" else None
    if isinstance(payload, dict) and payload.get("type") in {"function_call", "custom_tool_call"} and isinstance(payload.get("name"), str):
        return [(payload["name"], payload.get("arguments") if payload.get("type") == "function_call" else payload.get("input"))]
    return []


def note(result: dict, runtime: str, raw: bytes, record: dict, at: str | None) -> None:
    """Fold any plan call in this record into the session's plan."""
    if not any(mark in raw for mark in PLAN_MARKS): return
    for name, value in tool_calls(runtime, record):
        if any(name.endswith(mark.decode()) for mark in PLAN_MARKS): apply(result, name, value, at)


def public(value: object) -> dict | None:
    """The plan as the snapshot carries it."""
    if not isinstance(value, dict) or not value.get("steps"): return None
    return {"title": value.get("title"), "note": value.get("note"), "steps": value["steps"], "updated_at": value.get("updated_at"), "closed": bool(value.get("closed"))}


def codex_message_detail(payload: dict) -> str | None:
    content = payload.get("content")
    if isinstance(content, list):
        for block in content:
            if isinstance(block, dict) and isinstance(block.get("text"), str): return first_line(block["text"])
    return None
