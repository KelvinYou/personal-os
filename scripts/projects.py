#!/usr/bin/env python3
# flow: projects
"""Validate config/projects.yaml and print each registered project's git state.

Read-only: never fetches, never touches a worktree. Exit 1 on registry errors
(bad enum, duplicate name, missing path, submodule flag out of sync with
.gitmodules); dirty or missing checkouts are reported, not failed.

Run: make projects [STATUS=active] [KIND=own]
"""
from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path
from typing import Any

import yaml

ROOT = Path(__file__).resolve().parent.parent
REGISTRY = ROOT / "config" / "projects.yaml"
KINDS = {"own", "upstream"}
STATUSES = {"incubating", "active", "dormant", "archived"}
REQUIRED = ("name", "path", "kind", "status")


def load(path: Path = REGISTRY) -> list[dict[str, Any]]:
    doc = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    return list(doc.get("projects") or [])


def _gitmodule_paths(root: Path) -> set[str]:
    f = root / ".gitmodules"
    if not f.exists():
        return set()
    out = subprocess.run(
        ["git", "config", "--file", str(f), "--get-regexp", r"^submodule\..*\.path$"],
        capture_output=True, text=True,
    ).stdout
    return {line.split(maxsplit=1)[1] for line in out.splitlines() if " " in line}


def validate(projects: list[dict[str, Any]], root: Path = ROOT) -> list[str]:
    errors: list[str] = []
    seen: set[str] = set()
    submodules = _gitmodule_paths(root)
    for p in projects:
        name = p.get("name", "?")
        for k in REQUIRED:
            if not p.get(k):
                errors.append(f"{name}: missing '{k}'")
        if name in seen:
            errors.append(f"{name}: duplicate name")
        seen.add(name)
        if p.get("kind") not in KINDS:
            errors.append(f"{name}: kind must be one of {sorted(KINDS)}")
        if p.get("status") not in STATUSES:
            errors.append(f"{name}: status must be one of {sorted(STATUSES)}")
        rel = str(p.get("path", ""))
        if rel and not (root / rel).exists():
            errors.append(f"{name}: path {rel} does not exist")
        if bool(p.get("submodule")) != (rel in submodules):
            errors.append(f"{name}: 'submodule' flag disagrees with .gitmodules for {rel}")
    return errors


def _git(repo: Path, *args: str) -> str | None:
    r = subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else None


def git_state(repo: Path) -> dict[str, str]:
    if not repo.exists() or _git(repo, "rev-parse", "--show-toplevel") is None:
        return {"branch": "-", "worktree": "no-git", "last": "-"}
    branch = _git(repo, "rev-parse", "--abbrev-ref", "HEAD") or "?"
    dirty = _git(repo, "status", "--porcelain") or ""
    return {
        "branch": branch,
        "worktree": f"dirty({len(dirty.splitlines())})" if dirty else "clean",
        "last": _git(repo, "log", "-1", "--format=%cs") or "-",
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--status")
    ap.add_argument("--kind")
    args = ap.parse_args(argv)

    projects = load()
    errors = validate(projects)
    rows = [p for p in projects
            if (not args.status or p.get("status") == args.status)
            and (not args.kind or p.get("kind") == args.kind)]
    print(f"{'name':<20} {'kind':<9} {'status':<11} {'path':<26} {'branch':<8} {'worktree':<10} last")
    for p in rows:
        s = git_state(ROOT / str(p.get("path", "")))
        print(f"{p['name']:<20} {p['kind']:<9} {p['status']:<11} {p['path']:<26} "
              f"{s['branch']:<8} {s['worktree']:<10} {s['last']}")
    for e in errors:
        print(f"[Status: Critical] {e}")
    if not errors:
        print(f"[Status: OK] {len(projects)} projects registered")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
