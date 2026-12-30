#!/usr/bin/env python3
"""Copy shared skill files from ../agent-toolkit, the only place they are edited.

    python3 scripts/sync_toolkit.py          # fetch, stop if the toolkit is behind its remote, then copy
    python3 scripts/sync_toolkit.py --check  # compare only, no network; exit 1 when a file differs

Files with personal-os wording (SKILL.md, evals, the visual guide) are not listed: port those by hand.
"""
import argparse
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TOOLKIT = Path(os.environ.get("AGENT_TOOLKIT", ROOT.parent / "agent-toolkit"))
SKILL = "skills/diagram-flow"
KIT = f"{SKILL}/scripts/diagram-kit"
KIT_FILES = ["kit.js", "tokens.json", "lanes.mjs", "grid.mjs", "template.html", "playwright.mjs", "render.mjs", "bake-svg.mjs", "extract-svg.py"]
# Toolkit path -> personal-os path. A folder is copied whole.
SHARED = {
    **{f"{KIT}/{name}": f"scripts/diagram/{name}" for name in KIT_FILES},
    f"{KIT}/interactive": "scripts/diagram/interactive",
    f"{SKILL}/references/interactive-diagrams.md": "docs/diagram-interactive.md",
    f"{SKILL}/references/renderer-contracts.md": ".agents/skills/diagram-flow/references/renderer-contracts.md",
    f"{SKILL}/scripts/check_mermaid.py": ".agents/skills/diagram-flow/scripts/check_mermaid.py",
}
# The kit sits in another folder here, so paths in a copied document change with it.
REWRITE = {"docs/diagram-interactive.md": [("scripts/diagram-kit/", "scripts/diagram/"), ("<kit>", "scripts/diagram")]}


def pairs(toolkit=TOOLKIT, root=ROOT):
    """Yield (local path, wanted bytes, or None when the toolkit no longer has the file)."""
    for source, target in SHARED.items():
        src = toolkit / source
        if src.is_dir():
            names = {p.relative_to(src) for p in src.rglob("*") if p.is_file()}
            local = root / target
            names |= {p.relative_to(local) for p in local.rglob("*") if p.is_file()}
            for name in sorted(n for n in names if n.name != ".DS_Store"):
                yield local / name, (src / name).read_bytes() if (src / name).exists() else None
            continue
        data = src.read_bytes()
        for old, new in REWRITE.get(target, []):
            data = data.replace(old.encode(), new.encode())
        yield root / target, data


def differing(toolkit=TOOLKIT, root=ROOT):
    return [(path, want) for path, want in pairs(toolkit, root) if (path.read_bytes() if path.exists() else None) != want]


def git(*args):
    return subprocess.run(["git", "-C", str(TOOLKIT), *args], capture_output=True, text=True, check=True).stdout.strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--check", action="store_true", help="compare only")
    args = parser.parse_args()
    if not (TOOLKIT / SKILL).is_dir():
        print(f"[Status: Warning] shared skill files NOT compared: {TOOLKIT} is missing")
        return 0 if args.check else 1
    if not args.check:
        git("fetch", "--quiet")
        behind = git("rev-list", "--count", "HEAD..@{upstream}")
        if behind != "0":
            print(f"[Status: Critical] agent-toolkit is {behind} commit(s) behind; run: git -C {TOOLKIT} pull --ff-only")
            return 1
    changed = differing()
    if args.check:
        for path, _ in changed:
            print(f"[Status: Critical] {path.relative_to(ROOT)} differs from agent-toolkit")
        if changed:
            print("Edit the file in agent-toolkit, then run: python3 scripts/sync_toolkit.py")
            return 1
        print("[Status: OK] shared skill files match agent-toolkit")
        return 0
    for path, want in changed:
        if want is None:
            print(f"[Status: Warning] {path.relative_to(ROOT)} is not in agent-toolkit; move it there or delete it")
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(want)
        print(f"copied {path.relative_to(ROOT)}")
    left = differing()
    print(f"[Status: {'Warning' if left else 'OK'}] {len(changed) - len(left)} file(s) copied, {len(left)} left")
    return 1 if left else 0


if __name__ == "__main__":
    sys.exit(main())
