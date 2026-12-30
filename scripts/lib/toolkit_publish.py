"""Commit and push the agent-toolkit files that scripts/toolkit_sync.py put there.

Only paths in the lock's `pending` list are committed, so the owner's own unfinished
work in the toolkit is never swept in. Every refusal keeps `pending`, and the next
sync tries again.
"""
from __future__ import annotations

import ast
import json
import re
import shutil
import subprocess
from pathlib import Path


def git(repo: Path, *args: str, timeout: int = 30) -> subprocess.CompletedProcess[str]:
    try:
        return subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True,
                              timeout=timeout, check=False, stdin=subprocess.DEVNULL)
    except subprocess.TimeoutExpired:
        return subprocess.CompletedProcess(args, 124, "", f"git {args[0]} timed out")


def out(repo: Path, *args: str) -> str:
    return git(repo, *args).stdout.strip()


def dirty(repo: Path) -> set[str]:
    rows = git(repo, "status", "--porcelain=v1", "--no-renames", "--untracked-files=all", "-z").stdout
    return {row[3:] for row in rows.split("\0") if row}


def unit(path: str) -> str:
    """The part of the toolkit a file belongs to: `skills/<name>`, `hooks`, or the file itself."""
    parts = path.split("/")
    return "/".join(parts[:2]) if parts[0] == "skills" and len(parts) > 2 else parts[0]


def problem_in(path: Path, private: list[re.Pattern[str]]) -> str | None:
    """Why this file must not be published: a private term, or it does not parse."""
    if not path.is_file():
        return None  # a deletion
    text = path.read_text(encoding="utf-8", errors="replace")
    for term in private:
        if m := term.search(text):
            return f"contains private term {m.group(0)!r}"
    try:
        if path.suffix == ".json":
            json.loads(text)
        elif path.suffix == ".py":
            ast.parse(text)
    except (ValueError, SyntaxError) as exc:
        return f"does not parse: {exc}"
    if path.suffix in {".js", ".mjs"} and shutil.which("node"):
        res = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True, check=False)
        if res.returncode:
            return "does not parse (node --check)"
    return None


def publish(repo: Path, cfg: dict, lock: dict, private: list[re.Pattern[str]], hold: set[str]) -> tuple[bool, str] | None:
    """Commit and push pending paths. (ok, message), or None when there is nothing to do.
    `hold` are paths whose port is still open. Updates `pending` and `unpushed` in `lock`."""
    changed = dirty(repo)
    lock["pending"] = sorted(set(lock.get("pending", [])) & changed)
    paths = [p for p in lock["pending"] if p not in hold]
    if not paths and not lock.get("unpushed"):
        return None

    branch = cfg["branch"]
    if out(repo, "symbolic-ref", "--short", "HEAD") != branch:
        return False, f"not published: {repo.name} is not on {branch}"
    if out(repo, "config", "user.email") != cfg["author_email"]:
        return False, f"not published: git user.email in {repo.name} is not {cfg['author_email']}"
    for path in paths:
        if why := problem_in(repo / path, private):
            return False, f"not published: {path} {why}"

    if git(repo, "fetch", "--quiet", "origin", branch, timeout=20).returncode:
        return False, "not published: cannot reach origin; the next sync tries again"
    remote, head = f"origin/{branch}", out(repo, "rev-parse", "HEAD")
    if out(repo, "rev-list", "--count", f"HEAD..{remote}") != "0":
        return False, f"not published: {repo.name} is behind {remote}; pull first"
    if out(repo, "rev-list", "--count", f"{remote}..HEAD") == "0":
        lock.pop("unpushed", None)
    elif head != lock.get("unpushed"):
        return False, f"not published: {repo.name} has unpushed commits that this script did not make"

    if paths:
        units = sorted({unit(p) for p in paths})
        names = ", ".join(Path(u).name for u in units)
        git(repo, "add", "-A", "--", *paths)
        # --only: anything else the owner has staged stays staged and out of this commit.
        done = git(repo, "commit", "--quiet", "--only", "-m", f"chore(sync): update {names}", "--", *paths)
        if done.returncode:
            return False, f"not published: commit failed: {(done.stderr or done.stdout).strip()[-300:]}"
        lock["pending"] = [p for p in lock["pending"] if p not in paths]
        lock["unpushed"] = out(repo, "rev-parse", "HEAD")
    if not lock.get("unpushed"):
        return None
    pushed = git(repo, "push", "--quiet", "origin", f"HEAD:{branch}", timeout=40)
    if pushed.returncode:
        return False, f"committed but not pushed; the next sync tries again: {pushed.stderr.strip()[-300:]}"
    sha = lock.pop("unpushed")
    return True, f"pushed {sha[:7]} to {repo.name} {branch}: {out(repo, 'log', '-1', '--format=%s')}"
