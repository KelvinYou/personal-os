#!/usr/bin/env python3
"""Render docs/skills-cheatsheet.md from config/skills-cheatsheet.yaml.

Usage:
    skills_cheatsheet.py           write the Markdown
    skills_cheatsheet.py --check   exit 1 on validation errors or a stale Markdown file
"""
from __future__ import annotations

import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "config" / "skills-cheatsheet.yaml"
OUTPUT = ROOT / "docs" / "skills-cheatsheet.md"
SKILLS_DIR = ROOT / ".agents" / "skills"


def repo_skills(skills_dir: Path = SKILLS_DIR) -> set[str]:
    return {p.parent.name for p in skills_dir.glob("*/SKILL.md")}


def load(source: Path = SOURCE) -> dict:
    return yaml.safe_load(source.read_text(encoding="utf-8"))


def validate(data: dict, skills: set[str], root: Path = ROOT) -> list[str]:
    errors: list[str] = []
    seen: dict[str, int] = {}
    for group in data.get("groups", []):
        for entry in group.get("entries", []):
            label = entry.get("skill") or entry.get("when", "?")
            if not entry.get("when"):
                errors.append(f"{label}: missing `when`")
            if not entry.get("skill") and not entry.get("see"):
                errors.append(f"{label}: needs a `skill` or `see`")
            skill = entry.get("skill")
            if skill:
                seen[skill] = seen.get(skill, 0) + 1
                if not entry.get("global") and skill not in skills:
                    errors.append(f"{skill}: not in .agents/skills/ (add `global: true` if it is a user/plugin skill)")
                if entry.get("global") and skill in skills:
                    errors.append(f"{skill}: is a repo skill; drop `global: true`")
            for ref in entry.get("see", []):
                if ref.startswith("data/"):
                    errors.append(f"{label}: `see` must not point into private data/: {ref}")
                elif not (root / ref.split("#")[0]).exists():
                    errors.append(f"{label}: `see` path does not exist: {ref}")
    errors += [f"{s}: listed {n} times" for s, n in seen.items() if n > 1]
    errors += [f"{s}: repo skill missing from cheat sheet" for s in sorted(skills - seen.keys())]
    return errors


def _link(ref: str) -> str:
    # The Markdown lives in docs/, so strip that prefix or climb out of it.
    target = ref[len("docs/"):] if ref.startswith("docs/") else f"../{ref}"
    return f"[`{Path(ref.split('#')[0]).name}`]({target})"


def render(data: dict) -> str:
    lines = [
        "# Skill 速查表：我想做 X → 用什么",
        "",
        "> 由 `config/skills-cheatsheet.yaml` 生成，改那里后运行 `make skills-cheatsheet`；`make test` 会检查是否同步。",
        "> 给人看的索引。Agent 的路由以各 skill 的 `description` 为准：某个 skill 该触发没触发，改它的 description。",
        "",
    ]
    for group in data["groups"]:
        lines += [f"## {group['title']}", "", "| 我想… | 用 | 参考 |", "|---|---|---|"]
        for e in group["entries"]:
            skill = f"`/{e['skill']}`" if e.get("skill") else "—"
            if e.get("global"):
                skill += " ¹"
            see = "<br>".join(_link(r) for r in e.get("see", [])) or ""
            lines.append(f"| {e['when']} | {skill} | {see} |")
        lines.append("")
    lines.append("¹ 用户级 / 插件 skill，不在本仓库 `.agents/skills/`。")
    return "\n".join(lines) + "\n"


def main(argv: list[str]) -> int:
    data = load()
    errors = validate(data, repo_skills())
    if errors:
        print("[Status: Error] skills cheat sheet:\n  " + "\n  ".join(errors))
        return 1
    text = render(data)
    if "--check" in argv:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != text:
            print("[Status: Error] docs/skills-cheatsheet.md is stale; run `make skills-cheatsheet`")
            return 1
        print("[Status: OK] skills cheat sheet in sync")
        return 0
    OUTPUT.write_text(text, encoding="utf-8")
    print(f"[Status: OK] wrote {OUTPUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
