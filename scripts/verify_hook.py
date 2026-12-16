#!/usr/bin/env python3
# flow: docs-check
"""Claude Code Stop hook: "done" means the checks for code changed this session pass.

Reads the hook JSON on stdin. Collects files changed since this session's transcript
was created (uncommitted modified/untracked files, plus files in commits made since
then) and runs only the checks those files need:

- Python under scripts/ or tests/  -> the unittest suite (~10 s)
- TypeScript/JS under web/         -> `npm run typecheck` and `npm run test` (~13 s)

Separately, it scans added lines in changed test files for skip/only/xfail markers:
an agent that cannot edit its way past a check is the point of the hook
(dev-sop.md § Bug acceptance contract: never weaken or skip required checks).

On any failure it returns {"decision": "block"} once; `stop_hook_active` lets the
next stop through, so the agent must either fix the failure or report it as
unverified. Set PERSONAL_OS_VERIFY_HOOK=0 to disable. Always exits 0.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# The python suite alone takes ~75-92s (2026-12-16), so 90 timed out a passing run.
# .claude/settings.json gives the whole hook 600s: up to three checks x 180s fit.
CHECK_TIMEOUT_SECONDS = 180
OUTPUT_TAIL_LINES = 30

PY_PREFIXES = ("scripts/", "tests/")
WEB_SUFFIXES = (".ts", ".tsx", ".mts", ".mjs", ".js")
WEB_EXCLUDE = ("web/node_modules/", "web/.next/", "web/public/")
TEST_FILE = re.compile(r"^(tests/.*\.py|web/tests/.*\.(ts|tsx|mts|mjs))$")
# Anchored at line start so markers quoted inside strings (e.g. fixtures) do not count.
TAMPER = re.compile(
    r"^\s*(?:"
    r"(?:it|test|describe|test\.describe)\.(?:skip|only|todo|fixme)\s*\("  # vitest / playwright
    r"|x(?:it|describe)\s*\("
    r"|@(?:unittest\.)?(?:skip(?:If|Unless)?|expectedFailure)\b"           # unittest
    r"|@pytest\.mark\.(?:skip|skipif|xfail)\b"
    r"|self\.skipTest\s*\("
    r")"
)


@dataclass(frozen=True)
class Check:
    name: str
    cmd: list[str]
    cwd: Path


def session_start(transcript: str | None) -> float | None:
    if not transcript or not Path(transcript).is_file():
        return None
    st = Path(transcript).stat()
    return getattr(st, "st_birthtime", st.st_ctime)


def _git(args: list[str], root: Path) -> str:
    try:
        return subprocess.run(["git", *args], cwd=root, capture_output=True, text=True,
                              timeout=15, check=False).stdout
    except (OSError, subprocess.TimeoutExpired):
        return ""


EDIT_TOOLS = {"Edit": "file_path", "Write": "file_path", "MultiEdit": "file_path",
              "NotebookEdit": "notebook_path"}


def session_activity(transcript: Path | None, root: Path) -> tuple[set[str], str] | None:
    """(repo-relative paths this session's Edit/Write calls named, all its Bash commands
    joined), or None when the transcript cannot be read. Edits made by subagents live in
    their own transcripts and are not seen here."""
    if transcript is None:
        return None
    try:
        lines = Path(transcript).read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        return None
    edited: set[str] = set()
    commands: list[str] = []
    resolved_root = root.resolve()
    for line in lines:
        try:
            entry = json.loads(line)
        except json.JSONDecodeError:
            continue
        if not isinstance(entry, dict) or entry.get("type") != "assistant":
            continue
        content = (entry.get("message") or {}).get("content")
        for block in content if isinstance(content, list) else []:
            if not isinstance(block, dict) or block.get("type") != "tool_use":
                continue
            inputs = block.get("input") or {}
            name = block.get("name")
            if name in EDIT_TOOLS and isinstance(inputs.get(EDIT_TOOLS[name]), str):
                try:
                    rel = Path(inputs[EDIT_TOOLS[name]]).resolve().relative_to(resolved_root)
                except ValueError:
                    continue
                edited.add(rel.as_posix())
            elif name == "Bash" and isinstance(inputs.get("command"), str):
                commands.append(inputs["command"])
    return edited, "\n".join(commands)


def changed_files(root: Path, since: float, transcript: Path | None = None) -> list[str]:
    """Repo-relative paths touched this session: dirty files with mtime >= since,
    plus every file in commits made since then (a commit must not skip the gate).

    With a readable transcript, only files this session edited (Edit/Write) or named in
    a Bash command are kept, so another session working in the same checkout does not
    trip this one's gate. Missed by design, the price of not blaming other sessions: a file
    changed only by a script this session ran without naming it, or named in Bash by a
    path relative to a `cd` (e.g. `cd tests && sed -i ... test_a.py`)."""
    candidates = _touched_files(root, since)
    activity = session_activity(transcript, root)
    if activity is None:
        return candidates
    edited, commands = activity
    # Whole repo-relative path only: a bare file name ("README.md") matched files all over the repo.
    return [rel for rel in candidates if rel in edited or rel in commands]


def _touched_files(root: Path, since: float) -> list[str]:
    out: set[str] = set()
    dirty = _git(["ls-files", "-m", "-o", "--exclude-standard"], root).splitlines()
    for rel in dirty:
        p = root / rel
        try:
            if p.is_file() and p.stat().st_mtime >= since:
                out.add(rel)
        except OSError:
            continue
    committed = _git(["log", f"--since=@{int(since)}", "--name-only", "--pretty=format:"], root)
    out.update(line for line in committed.splitlines() if line and (root / line).is_file())
    return sorted(out)


def needs_python(path: str) -> bool:
    return path.endswith(".py") and path.startswith(PY_PREFIXES)


def needs_web(path: str) -> bool:
    return (path.startswith("web/") and path.endswith(WEB_SUFFIXES)
            and not path.startswith(WEB_EXCLUDE))


def plan_checks(paths: list[str], root: Path) -> list[Check]:
    checks: list[Check] = []
    if any(needs_python(p) for p in paths):
        py = root / ".venv" / "bin" / "python3"
        checks.append(Check("python unit tests",
                            [str(py if py.exists() else Path(sys.executable)),
                             "-m", "unittest", "discover", "-s", "tests", "-t", ".", "-q"], root))
    if any(needs_web(p) for p in paths) and (root / "web" / "node_modules").is_dir():
        checks.append(Check("web typecheck", ["npm", "run", "--silent", "typecheck"], root / "web"))
        checks.append(Check("web unit tests", ["npm", "run", "--silent", "test"], root / "web"))
    return checks


def added_lines(path: str, root: Path) -> list[str]:
    """Lines added relative to HEAD; an untracked file counts as entirely added."""
    tracked = _git(["ls-files", "--error-unmatch", path], root).strip()
    if not tracked:
        try:
            return (root / path).read_text(encoding="utf-8", errors="replace").splitlines()
        except OSError:
            return []
    diff = _git(["diff", "HEAD", "--unified=0", "--", path], root)
    return [ln[1:] for ln in diff.splitlines() if ln.startswith("+") and not ln.startswith("+++")]


def tamper_findings(paths: list[str], root: Path) -> list[str]:
    findings = []
    for path in paths:
        if not TEST_FILE.match(path):
            continue
        for line in added_lines(path, root):
            if TAMPER.search(line):
                findings.append(f"{path}: {line.strip()[:160]}")
    return findings


def run_check(check: Check) -> str | None:
    """None when the check passes, otherwise the tail of its output."""
    try:
        res = subprocess.run(check.cmd, cwd=check.cwd, capture_output=True, text=True,
                             timeout=CHECK_TIMEOUT_SECONDS, check=False)
    except subprocess.TimeoutExpired:
        return f"timed out after {CHECK_TIMEOUT_SECONDS}s"
    except OSError as exc:
        return f"could not start: {exc}"
    if res.returncode == 0:
        return None
    tail = (res.stdout + res.stderr).strip().splitlines()[-OUTPUT_TAIL_LINES:]
    return "\n".join(tail)


def main() -> int:
    if os.environ.get("PERSONAL_OS_VERIFY_HOOK") == "0":
        return 0
    try:
        event = json.load(sys.stdin)
    except json.JSONDecodeError:
        return 0
    if event.get("stop_hook_active"):
        return 0
    transcript = event.get("transcript_path")
    since = session_start(transcript)
    if since is None:
        return 0
    paths = changed_files(ROOT, since, Path(transcript))
    if not paths:
        return 0

    sections = []
    tampered = tamper_findings(paths, ROOT)
    if tampered:
        sections.append("Skip/only/xfail markers added to tests changed this session:\n"
                        + "\n".join(f"  {t}" for t in tampered)
                        + "\nRemove them, or tell the owner which contract changed and why "
                          "the test no longer applies (docs/dev-sop.md § Bug acceptance contract).")
    for check in plan_checks(paths, ROOT):
        failure = run_check(check)
        if failure:
            sections.append(f"{check.name} failed (`{' '.join(check.cmd)}` in {check.cwd.name}/):\n"
                            f"{failure}")
    if sections:
        reason = ("Verification gate (scripts/verify_hook.py): code changed this session does not pass "
                  "its checks.\n\n" + "\n\n".join(sections)
                  + "\n\nFix the failures and re-run the command. If a failure predates this session, "
                    "show the evidence and report the work as unverified, not done.")
        print(json.dumps({"decision": "block", "reason": reason}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
