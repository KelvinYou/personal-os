#!/usr/bin/env python3
# flow: eval
"""Claude Code PostToolUse hook for the lab repos: say it while the session is still running, not after, when it
passes the request or image budget. Budgets, advice and counting come from agent_cost.py, so this and `record` agree.

  python3 scripts/budget_hook.py <repo>     hook event on stdin; registered in each lab's .claude/settings.json

Speaks once per further budget step (100 requests, 20 images, …). Never fails a tool call.
"""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

ADVICE = {"requests": "finish this step, write down what is left, and continue in a fresh session",
          "images": "read text first and open one contact sheet, not each picture"}


def over(metrics: dict, limits: dict, spoken: dict, advice: dict | None = None) -> tuple[list[str], dict]:
    """(new warnings, steps already spoken for)."""
    out, now = [], dict(spoken)
    for key, text in {**ADVICE, **(advice or {})}.items():
        limit = limits.get(key)
        step = int(metrics.get(key, 0) // limit) if limit else 0
        if step > spoken.get(key, 0):
            out.append(f"{key} {metrics[key]} is over the budget of {limit}: {text}.")
            now[key] = step
    return out, now


def main() -> None:
    try:
        repo, event = sys.argv[1], json.load(sys.stdin)
        import agent_cost
        rules = agent_cost.repo_rules(repo)
        metrics = agent_cost.session_metrics(Path(event["transcript_path"]), rules)
        state = Path(tempfile.gettempdir()) / f"{repo}-budget-{event['session_id']}.json"
        spoken = json.loads(state.read_text()) if state.is_file() else {}
        messages, spoken = over(metrics, agent_cost.budgets(rules), spoken, rules.get("advice"))
        if messages:
            state.write_text(json.dumps(spoken))
            print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse",
                                                     "additionalContext": "Token budget: " + " ".join(messages)}}))
    except (Exception, SystemExit) as exc:  # a broken meter must not break the work
        print(f"budget hook skipped: {exc}", file=sys.stderr)


if __name__ == "__main__":
    main()
