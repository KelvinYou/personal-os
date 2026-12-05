"""Workflow registry: config/workflows.toml, validated against the repo.

Standard library only — scripts/doctor.py imports this and must run on the
system python3 when .venv is broken.

The registry is the hand-kept part; everything it is checked against
(skills on disk, Claude Code skill links, Makefile targets, hooks in
.claude/settings.json, launchd jobs) is read from the real files, so a
renamed skill or a new hook shows up as drift instead of silently
disappearing from the inventory.
"""
from __future__ import annotations

import json
import re
import tomllib
from dataclasses import dataclass, field
from pathlib import Path

REGISTRY_PATH = Path("config") / "workflows.toml"
TRIGGERS = ("manual", "hook", "schedule")
AREAS = ("life", "dev")
LAUNCHD_PREFIX = "com.personal-os."
_HOOK_SCRIPT = re.compile(r"scripts/([\w./-]+\.py)")
_MAKE_TARGET = re.compile(r"^([a-zA-Z0-9][\w.-]*)\s*:(?!=)", re.M)


@dataclass
class Problem:
    level: str  # "error" | "warning"
    message: str


@dataclass
class Workflow:
    id: str
    title: str
    area: str
    trigger: str
    skill: str | None = None
    make: list[str] = field(default_factory=list)
    event: str | None = None
    scripts: list[str] = field(default_factory=list)
    launchd: str | None = None
    schedule: str | None = None
    claude: bool = True

    def summary(self) -> str:
        parts = [f"trigger: {self.trigger}"]
        if self.event:
            parts.append(f"event: {self.event}")
        if self.schedule:
            parts.append(f"schedule: {self.schedule}")
        if self.launchd:
            parts.append(f"launchd: {self.launchd}")
        if self.skill:
            parts.append(f"skill: {self.skill}")
        return f"{self.title} · " + " · ".join(parts)


def load_registry(root: Path) -> tuple[list[Workflow], list[Problem]]:
    path = root / REGISTRY_PATH
    if not path.is_file():
        return [], [Problem("error", f"{REGISTRY_PATH} missing")]
    try:
        raw = tomllib.loads(path.read_text(encoding="utf-8"))
    except tomllib.TOMLDecodeError as exc:
        return [], [Problem("error", f"{REGISTRY_PATH} is not valid TOML: {exc}")]

    workflows: list[Workflow] = []
    problems: list[Problem] = []
    known = set(Workflow.__dataclass_fields__)
    for i, entry in enumerate(raw.get("workflow", [])):
        label = entry.get("id", f"#{i + 1}")
        extra = set(entry) - known
        if extra:
            problems.append(Problem("error", f"workflow {label}: unknown field(s) {', '.join(sorted(extra))}"))
            continue
        missing = [k for k in ("id", "title", "area", "trigger") if k not in entry]
        if missing:
            problems.append(Problem("error", f"workflow {label}: missing {', '.join(missing)}"))
            continue
        workflows.append(Workflow(**entry))
    return workflows, problems


def makefile_targets(root: Path) -> set[str]:
    makefile = root / "Makefile"
    if not makefile.is_file():
        return set()
    return set(_MAKE_TARGET.findall(makefile.read_text(encoding="utf-8")))


def skill_dirs(root: Path) -> set[str]:
    skills = root / ".agents" / "skills"
    if not skills.is_dir():
        return set()
    return {
        p.name
        for p in skills.iterdir()
        if p.is_dir() and not p.name.endswith("-workspace") and (p / "SKILL.md").is_file()
    }


def hook_scripts(root: Path) -> dict[str, set[str]]:
    """Hook event -> scripts/<name>.py referenced by .claude/settings.json."""
    settings = root / ".claude" / "settings.json"
    if not settings.is_file():
        return {}
    try:
        hooks = json.loads(settings.read_text(encoding="utf-8")).get("hooks", {})
    except json.JSONDecodeError:
        return {}
    out: dict[str, set[str]] = {}
    for event, groups in hooks.items():
        for group in groups:
            for hook in group.get("hooks", []):
                for script in _HOOK_SCRIPT.findall(hook.get("command", "")):
                    out.setdefault(event, set()).add(script)
    return out


def validate(root: Path, workflows: list[Workflow]) -> list[Problem]:
    """Repo-only checks (no machine state), so `make flows` stays deterministic."""
    problems: list[Problem] = []
    targets = makefile_targets(root)
    skills = skill_dirs(root)
    claude_skills = root / ".claude" / "skills"
    seen: set[str] = set()
    used_skills: set[str] = set()
    registered_hooks: set[tuple[str, str]] = set()

    for w in workflows:
        where = f"workflow {w.id}"
        if w.id in seen:
            problems.append(Problem("error", f"{where}: duplicate id"))
        seen.add(w.id)
        if w.trigger not in TRIGGERS:
            problems.append(Problem("error", f"{where}: trigger must be one of {', '.join(TRIGGERS)}"))
        if w.area not in AREAS:
            problems.append(Problem("error", f"{where}: area must be one of {', '.join(AREAS)}"))
        if w.skill:
            used_skills.add(w.skill)
            if w.skill not in skills:
                problems.append(Problem("error", f"{where}: skill {w.skill} not found in .agents/skills/"))
            elif w.claude and not (claude_skills / w.skill).exists():
                problems.append(Problem(
                    "warning",
                    f"{where}: skill {w.skill} is not linked into .claude/skills/ "
                    "(link it, or set claude = false if Claude Code should not see it)",
                ))
        for target in w.make:
            if target not in targets:
                problems.append(Problem("error", f"{where}: make target {target} not in Makefile"))
        if w.trigger == "hook":
            if not w.event or not w.scripts:
                problems.append(Problem("error", f"{where}: hook workflows need event and scripts"))
            for script in w.scripts:
                registered_hooks.add((w.event or "", script))
                if not (root / "scripts" / script).is_file():
                    problems.append(Problem("error", f"{where}: scripts/{script} not found"))
        if w.trigger == "schedule" and not w.launchd:
            problems.append(Problem("error", f"{where}: schedule workflows need a launchd label"))

    if claude_skills.is_dir():
        for link in sorted(claude_skills.iterdir()):
            if link.is_symlink() and not link.exists():
                problems.append(Problem("error", f".claude/skills/{link.name} is a broken link"))

    for skill in sorted(skills - used_skills):
        problems.append(Problem("warning", f"skill {skill} is not in any workflow in {REGISTRY_PATH}"))

    for event, scripts in sorted(hook_scripts(root).items()):
        for script in sorted(scripts):
            if not any(s == script for _, s in registered_hooks):
                problems.append(Problem(
                    "warning", f"{event} hook runs scripts/{script} but no hook workflow lists it"
                ))
    return problems


def launchd_labels(agents_dir: Path) -> set[str]:
    if not agents_dir.is_dir():
        return set()
    return {p.stem for p in agents_dir.glob(f"{LAUNCHD_PREFIX}*.plist")}


def validate_schedules(workflows: list[Workflow], agents_dir: Path) -> list[Problem]:
    """Machine-specific: compare registered launchd jobs with installed plists."""
    installed = launchd_labels(agents_dir)
    registered = {w.launchd for w in workflows if w.launchd}
    problems = [
        Problem("warning", f"launchd job {label} is installed but not in {REGISTRY_PATH}")
        for label in sorted(installed - registered)
    ]
    problems += [
        Problem("warning", f"launchd job {label} is registered but not installed on this machine")
        for label in sorted(registered - installed)
    ]
    return problems
