#!/usr/bin/env python3
"""Report workspace upstream status. Only --fetch contacts remotes."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path, PurePosixPath
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "git-commit" / "scripts"))
from repository_graph import graph_nodes, is_initialized_worktree, resolve_repo, topmost_repo


def git(repo: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", "-C", str(repo), *args],
        capture_output=True,
        encoding="utf-8",
        errors="surrogateescape",
        env={**os.environ, "GIT_TERMINAL_PROMPT": "0", "LC_ALL": "C"},
        timeout=30,
    )


def read_git(repo: Path, *args: str) -> str:
    result = git(repo, *args)
    if result.returncode:
        raise RuntimeError(args[0])
    return result.stdout


def overlaps(incoming: set[str], path: str, incoming_parents: set[str]) -> bool:
    return (
        path in incoming
        or path in incoming_parents
        or any(str(parent) in incoming for parent in PurePosixPath(path).parents)
    )


def inspect(repo: Path, fetch: bool) -> dict:
    if not is_initialized_worktree(repo):
        return {"state": "unavailable"}

    branch = git(repo, "symbolic-ref", "--quiet", "--short", "HEAD").stdout.strip()
    if not branch:
        return {"state": "detached"}

    row = {"branch": branch}
    remote = git(repo, "config", "--get", f"branch.{branch}.remote").stdout.strip()
    merge_ref = git(repo, "config", "--get", f"branch.{branch}.merge").stdout.strip()
    if not remote or not merge_ref:
        return {**row, "state": "no-upstream"}

    if fetch and remote != ".":
        result = git(repo, "fetch", "--no-recurse-submodules", "--", remote)
        if result.returncode:
            auth_errors = (
                "authentication failed", "could not read username", "repository not found",
                "permission denied (publickey", "invalid username or token",
            )
            state = "auth-or-access-failed" if any(
                error in result.stderr.lower() for error in auth_errors
            ) else "fetch-failed"
            return {**row, "state": state}

    upstream = git(repo, "rev-parse", "--verify", "@{upstream}")
    if upstream.returncode:
        return {**row, "state": "upstream-unavailable"}

    target = upstream.stdout.strip()
    counts = read_git(repo, "rev-list", "--left-right", "--count", f"HEAD...{target}")
    ahead, behind = map(int, counts.split())
    row.update(ahead=ahead, behind=behind)
    if not behind:
        return {**row, "state": "ahead" if ahead else "current"}
    if ahead:
        return {**row, "state": "diverged"}

    names = read_git(repo, "diff", "--name-only", "--no-renames", "-z", "HEAD", target)
    incoming = set(filter(None, names.split("\0")))
    incoming_parents = {str(parent) for path in incoming for parent in PurePosixPath(path).parents}
    status = read_git(
        repo, "status", "--porcelain=v1", "--no-renames", "--untracked-files=all",
        "--ignore-submodules=none", "-z",
    )
    conflicts = []
    blocked = []
    for entry in filter(None, status.split("\0")):
        code, path = entry[:2], entry[3:]
        if "U" in code or code in {"AA", "DD"}:
            conflicts.append(path)
        if overlaps(incoming, path, incoming_parents):
            blocked.append({"status": code, "path": path})

    if conflicts:
        return {**row, "state": "unmerged", "paths": conflicts}
    if blocked:
        return {**row, "state": "overlap", "paths": blocked}
    return {**row, "state": "can-fast-forward"}


def inspect_row(root: Path, repo: Path, fetch: bool) -> dict:
    name = str(repo.relative_to(root))
    try:
        return {"repo": name, **inspect(repo, fetch)}
    except subprocess.TimeoutExpired:
        return {"repo": name, "state": "timeout"}
    except (OSError, RuntimeError):
        return {"repo": name, "state": "inspection-failed"}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", default=".", help="workspace root or a configured submodule")
    parser.add_argument("--fetch", action="store_true", help="refresh each configured branch upstream")
    args = parser.parse_args()
    try:
        root = topmost_repo(resolve_repo(args.path))
    except RuntimeError as exc:
        parser.error(str(exc))

    repos = [node["path"] for node in graph_nodes(root)]
    private = root / "data"
    if private not in repos:
        repos.append(private)

    print("Upstream refs: fetched where available" if args.fetch else "Upstream refs: local only")
    with ThreadPoolExecutor() as executor:
        for row in executor.map(lambda repo: inspect_row(root, repo, args.fetch), repos):
            print(json.dumps(row))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
