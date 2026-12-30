#!/usr/bin/env python3
# flow: docs-check
"""Keep the public agent-toolkit plugin in step with the reusable parts of this repo.

config/toolkit_sync.yaml lists what is published. Files under `copy` are written to the
toolkit working tree after text replacement, unless they still contain a private term or
the toolkit copy was edited there. Files under `review` have a hand-generalised toolkit
version, so a change is only reported. With `publish` in the config, the synced and
acknowledged files are then committed and pushed (scripts/lib/toolkit_publish.py), but
never during working hours (scripts/git_hours.py).

Usage:
  toolkit_sync.py             copy what is safe, publish it, list what needs a person or agent
  toolkit_sync.py --check     same report, write nothing; exit 1 when anything is open
  toolkit_sync.py --ack PATH  mark a `review` source as ported (or as not worth porting);
                              its changed toolkit files are published by the next sync
  toolkit_sync.py --hook      Claude Code Stop hook: sync, then block once if a file this
                              session changed needs porting. Always exits 0.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import yaml

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import git_hours  # noqa: E402
import verify_hook  # noqa: E402
from lib import toolkit_publish  # noqa: E402

CONFIG = "config/toolkit_sync.yaml"
LOCK = "config/toolkit_sync.lock.json"
SKILLS = ".agents/skills"


@dataclass
class Report:
    copied: list[str] = field(default_factory=list)              # source paths
    attention: list[tuple[str, str]] = field(default_factory=list)  # (source path, what to do)
    hold: set[str] = field(default_factory=set)                  # toolkit paths not ready to publish


def blob_id(content: bytes) -> str:
    """Git blob id, so `git diff <id> -- <path>` shows a change since the last review."""
    return hashlib.sha1(b"blob %d\0" % len(content) + content).hexdigest()


def files_under(path: Path) -> list[Path]:
    if path.is_file():
        return [path]
    return sorted(p for p in path.rglob("*")
                  if p.is_file() and "__pycache__" not in p.parts and p.name != ".DS_Store")


def copy_pairs(root: Path, cfg: dict) -> list[tuple[str, str]]:
    """(source, destination) for every file under `copy`, both repo-relative."""
    pairs = []
    for entry in cfg.get("copy", []):
        base = root / entry["from"]
        found = {p for pattern in entry["include"] for p in base.glob(pattern)}
        for path in sorted(found & set(files_under(base))):
            rel = path.relative_to(base).as_posix()
            if rel not in entry.get("exclude", []):
                pairs.append((f"{entry['from']}/{rel}", f"{entry['to']}/{rel}"))
    return pairs


def review_state(root: Path, cfg: dict) -> dict[str, str]:
    return {p.relative_to(root).as_posix(): blob_id(p.read_bytes())
            for source in cfg.get("review", {}) for p in files_under(root / source)}


def review_target(cfg: dict, path: str) -> str:
    owner = next(s for s in cfg["review"] if path == s or path.startswith(s + "/"))
    return cfg["review"][owner] + path[len(owner):]


def undecided_skills(root: Path, cfg: dict) -> list[str]:
    decided = set(cfg.get("private_skills", []))
    decided |= {Path(e["from"]).name for e in cfg.get("copy", []) if e["from"].startswith(SKILLS)}
    decided |= {Path(s).name for s in cfg.get("review", {}) if s.startswith(SKILLS)}
    lock = root / "skills-lock.json"
    if lock.is_file():
        decided |= set(json.loads(lock.read_text(encoding="utf-8")).get("skills", {}))
    return sorted(p.parent.name for p in (root / SKILLS).glob("*/SKILL.md")
                  if p.parent.name not in decided)


def sync(root: Path, toolkit: Path, cfg: dict, lock: dict, write: bool = True) -> Report:
    """Copy what is safe and collect the rest. Updates `lock["copied"]` in place."""
    report = Report()
    copied = lock.setdefault("copied", {})
    private = [re.compile(term, re.I) for term in cfg.get("private_terms", [])]
    pairs = copy_pairs(root, cfg)
    for source, dest in pairs:
        text = (root / source).read_text(encoding="utf-8")
        for old, new in cfg.get("replace", []):
            text = text.replace(old, new)
        leak = next((m.group(0) for term in private if (m := term.search(text))), None)
        if leak:
            report.attention.append((source, f"not copied: contains private term {leak!r}. Reword it, or add "
                                             f"a `replace` rule in {CONFIG}"))
            continue
        content = text.encode("utf-8")
        target = toolkit / dest
        current = target.read_bytes() if target.is_file() else None
        if current == content:
            if write:
                copied[dest] = blob_id(content)
            continue
        if current is not None and blob_id(current) != copied.get(dest):
            report.attention.append((source, f"not copied: {toolkit.name}/{dest} was edited there. Bring that "
                                             "edit into this source, then make both files equal"))
            continue
        report.copied.append(source)
        if write:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)
            copied[dest] = blob_id(content)
            lock["pending"] = sorted({*lock.get("pending", []), dest})

    for dest in sorted(set(copied) - {d for _, d in pairs}):
        if (toolkit / dest).is_file():
            report.attention.append((dest, f"source is gone; delete {toolkit.name}/{dest} if it is no longer wanted"))
        elif write:
            del copied[dest]

    reviewed = lock.get("reviewed", {})
    for path, now in review_state(root, cfg).items():
        before = reviewed.get(path)
        if before != now:
            report.hold.add(review_target(cfg, path))
            see = f"see `git diff {before[:12]} -- {path}`" if before else "new file"
            report.attention.append((path, f"port the reusable part to {toolkit.name}/{review_target(cfg, path)} "
                                           f"({see}), then run toolkit_sync.py --ack {path}"))
    for name in undecided_skills(root, cfg):
        report.attention.append((f"{SKILLS}/{name}/SKILL.md",
                                 f"new skill: add it to `copy`, `review` or `private_skills` in {CONFIG}"))
    return report


def acknowledge(root: Path, cfg: dict, lock: dict, paths: list[str]) -> list[str]:
    """Record the current content of these review sources; returns the paths matched."""
    state = review_state(root, cfg)
    wanted = [p.rstrip("/") for p in paths]
    done = [p for p in state if any(p == w or p.startswith(w + "/") for w in wanted)]
    lock.setdefault("reviewed", {}).update({p: state[p] for p in done})
    return done


def ported_files(cfg: dict, acknowledged: list[str], changed: set[str]) -> set[str]:
    """Changed toolkit files that belong with these acknowledged sources: the same skill
    (or hooks/), plus the toolkit's own lists of skills."""
    units = {toolkit_publish.unit(review_target(cfg, p)) for p in acknowledged}
    files = {p for p in changed if toolkit_publish.unit(p) in units}
    return files | (changed & {"README.md", "CLAUDE.md"}) if files else files


def working_hours() -> bool:
    if not git_hours.CONFIG.is_file():
        return False
    zone = yaml.safe_load(git_hours.SETTINGS.read_text(encoding="utf-8"))["timezone"]
    return git_hours.blocked(datetime.now(ZoneInfo(zone)), git_hours.load())


def save_lock(root: Path, lock: dict) -> None:
    path = root / LOCK
    text = json.dumps(lock, indent=2, sort_keys=True) + "\n"
    if not path.is_file() or path.read_text(encoding="utf-8") != text:
        path.write_text(text, encoding="utf-8")


def hook_output(report: Report, session_paths: set[str], published: tuple[bool, str] | None = None) -> dict | None:
    mine = [f"- {p}: {todo}" for p, todo in report.attention if p in session_paths]
    if mine:
        return {"decision": "block", "reason": (
            "This session changed files that agent-toolkit also publishes (scripts/toolkit_sync.py):\n"
            + "\n".join(mine)
            + "\n\nUpdate the toolkit working tree now. That repo is public: no personal data, employer "
              "details or private repo names. If a change is only for this repo, --ack it and say so. "
              "Do not commit or push there yourself: after --ack this hook publishes the files.")}
    notes = []
    if report.copied:
        notes.append(f"updated {len(report.copied)} files: " + ", ".join(report.copied[:5])
                     + (" …" if len(report.copied) > 5 else ""))
    if published:
        notes.append(published[1])
    return {"systemMessage": "agent-toolkit: " + "; ".join(notes)} if notes else None


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description="Sync reusable parts of this repo to agent-toolkit.")
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="write nothing; exit 1 when anything is open")
    mode.add_argument("--ack", nargs="+", metavar="PATH", help="mark review sources as ported")
    mode.add_argument("--hook", action="store_true", help="Claude Code Stop hook (event JSON on stdin)")
    args = ap.parse_args(argv)

    cfg = yaml.safe_load((ROOT / CONFIG).read_text(encoding="utf-8"))
    toolkit = (ROOT / cfg["toolkit"]).resolve()
    if not (toolkit / "skills").is_dir():
        if not args.hook:
            print(f"[Status: Warning] toolkit not synced: {toolkit} is missing")
        return 0
    event = {}
    if args.hook:
        try:
            event = json.load(sys.stdin)
        except json.JSONDecodeError:
            return 0

    lock_path = ROOT / LOCK
    lock = json.loads(lock_path.read_text(encoding="utf-8")) if lock_path.is_file() else {}
    if args.ack:
        done = acknowledge(ROOT, cfg, lock, args.ack)
        if not done:
            print(f"[Status: Critical] no `review` source in {CONFIG} matches {', '.join(args.ack)}")
            return 1
        lock["pending"] = sorted({*lock.get("pending", []), *ported_files(cfg, done, toolkit_publish.dirty(toolkit))})
        save_lock(ROOT, lock)
        print("[Status: OK] marked as ported: " + ", ".join(done))
        return 0

    report = sync(ROOT, toolkit, cfg, lock, write=not args.check)
    published = None
    if not args.check:
        save_lock(ROOT, lock)  # before publishing, so a killed hook does not lose what it copied
        if cfg.get("publish") and (lock.get("pending") or lock.get("unpushed")):
            if working_hours():
                # Say so once, when the change is made, not on every later stop.
                published = (False, "commit and push wait until working hours end") if report.copied or not args.hook else None
            else:
                private = [re.compile(term, re.I) for term in cfg.get("private_terms", [])]
                published = toolkit_publish.publish(toolkit, cfg["publish"], lock, private, report.hold)
            save_lock(ROOT, lock)

    if args.hook:
        if event.get("stop_hook_active"):  # already blocked once: publish the port, never block again
            report.attention = []
        transcript = event.get("transcript_path")
        since = verify_hook.session_start(transcript)
        touched = set(verify_hook.changed_files(ROOT, since, Path(transcript))) if since is not None else set()
        out = hook_output(report, touched, published)
        if out:
            print(json.dumps(out, ensure_ascii=False))
        return 0

    for path in report.copied:
        print(f"{'would copy' if args.check else 'copied'}  {path}")
    for path, todo in report.attention:
        print(f"[Status: Warning] {path}: {todo}")
    if published:
        print(f"[Status: {'OK' if published[0] else 'Warning'}] {published[1]}")
    if not report.copied and not report.attention and not published:
        print("[Status: OK] agent-toolkit is up to date")
    return 1 if args.check and (report.copied or report.attention) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
