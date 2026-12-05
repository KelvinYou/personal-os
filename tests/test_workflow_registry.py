"""Tests for scripts/lib/flows/registry.py — config/workflows.toml drift checks.

Synthetic repos in a temp dir pin down each rule; the real registry is
covered by test_real_registry_has_no_errors.
"""
from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from lib.flows import load_registry, validate, validate_schedules  # noqa: E402

BASE_TOML = """
[[workflow]]
id = "weekly"
title = "Weekly report"
area = "life"
trigger = "manual"
skill = "weekly-review"
make = ["weekly"]

[[workflow]]
id = "stop-gate"
title = "Stop gate"
area = "dev"
trigger = "hook"
event = "Stop"
scripts = ["verify_hook.py"]
"""


class RegistryTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        (self.root / "config").mkdir()
        (self.root / "scripts").mkdir()
        (self.root / "scripts" / "verify_hook.py").write_text("", encoding="utf-8")
        (self.root / "Makefile").write_text("PYTHON := python3\nweekly:\n\t@echo hi\n", encoding="utf-8")
        skill = self.root / ".agents" / "skills" / "weekly-review"
        skill.mkdir(parents=True)
        (skill / "SKILL.md").write_text("---\nname: weekly-review\n---\n", encoding="utf-8")
        (self.root / ".agents" / "skills" / "weekly-review-workspace").mkdir()
        (self.root / ".claude" / "skills").mkdir(parents=True)
        (self.root / ".claude" / "skills" / "weekly-review").symlink_to(skill)
        self._settings({"Stop": ["verify_hook.py"]})

    def tearDown(self):
        self._tmp.cleanup()

    def _settings(self, hooks: dict[str, list[str]]):
        data = {
            "hooks": {
                event: [{"hooks": [{"type": "command", "command": f'python3 "$DIR/scripts/{s}"'} for s in scripts]}]
                for event, scripts in hooks.items()
            }
        }
        (self.root / ".claude" / "settings.json").write_text(json.dumps(data), encoding="utf-8")

    def _check(self, toml: str = BASE_TOML):
        (self.root / "config" / "workflows.toml").write_text(toml, encoding="utf-8")
        workflows, problems = load_registry(self.root)
        return workflows, problems + validate(self.root, workflows)

    def test_clean_registry_has_no_problems(self):
        workflows, problems = self._check()
        self.assertEqual(len(workflows), 2)
        self.assertEqual(problems, [])

    def test_unknown_skill_is_error(self):
        _, problems = self._check(BASE_TOML.replace('skill = "weekly-review"', 'skill = "gone"'))
        self.assertTrue(any(p.level == "error" and "skill gone" in p.message for p in problems))

    def test_unknown_make_target_is_error(self):
        _, problems = self._check(BASE_TOML.replace('make = ["weekly"]', 'make = ["weekly", "PYTHON"]'))
        self.assertTrue(any(p.level == "error" and "PYTHON" in p.message for p in problems))

    def test_broken_claude_link_is_error(self):
        (self.root / ".claude" / "skills" / "dead").symlink_to(self.root / "nowhere")
        _, problems = self._check()
        self.assertTrue(any(p.level == "error" and "dead is a broken link" in p.message for p in problems))

    def test_unlinked_skill_warns_unless_opted_out(self):
        (self.root / ".claude" / "skills" / "weekly-review").unlink()
        _, problems = self._check()
        self.assertTrue(any(p.level == "warning" and "not linked" in p.message for p in problems))
        _, problems = self._check(BASE_TOML.replace('make = ["weekly"]', 'make = ["weekly"]\nclaude = false'))
        self.assertEqual(problems, [])

    def test_unregistered_skill_warns_and_workspace_is_ignored(self):
        extra = self.root / ".agents" / "skills" / "travel-plan"
        extra.mkdir()
        (extra / "SKILL.md").write_text("", encoding="utf-8")
        _, problems = self._check()
        messages = [p.message for p in problems]
        self.assertTrue(any("travel-plan is not in any workflow" in m for m in messages))
        self.assertFalse(any("workspace" in m for m in messages))

    def test_unregistered_hook_script_warns(self):
        (self.root / "scripts" / "office_signal.py").write_text("", encoding="utf-8")
        self._settings({"Stop": ["verify_hook.py"], "SessionStart": ["office_signal.py"]})
        _, problems = self._check()
        self.assertTrue(any("SessionStart hook runs scripts/office_signal.py" in p.message for p in problems))

    def test_unknown_field_and_bad_trigger_are_errors(self):
        _, problems = self._check(BASE_TOML.replace('trigger = "manual"', 'trigger = "cron"\nowner = "me"'))
        self.assertTrue(any("unknown field(s) owner" in p.message for p in problems))
        _, problems = self._check(BASE_TOML.replace('trigger = "manual"', 'trigger = "cron"'))
        self.assertTrue(any("trigger must be one of" in p.message for p in problems))

    def test_schedule_drift_both_directions(self):
        toml = BASE_TOML + (
            '\n[[workflow]]\nid = "monthly"\ntitle = "Monthly"\narea = "life"\n'
            'trigger = "schedule"\nlaunchd = "com.personal-os.registered"\n'
        )
        workflows, problems = self._check(toml)
        self.assertEqual(problems, [])
        agents = self.root / "LaunchAgents"
        agents.mkdir()
        (agents / "com.personal-os.stray.plist").write_text("", encoding="utf-8")
        (agents / "com.other.app.plist").write_text("", encoding="utf-8")
        messages = [p.message for p in validate_schedules(workflows, agents)]
        self.assertEqual(len(messages), 2)
        self.assertTrue(any("stray is installed but not" in m for m in messages))
        self.assertTrue(any("registered is registered but not installed" in m for m in messages))

    def test_real_registry_has_no_errors(self):
        workflows, problems = load_registry(ROOT)
        problems += validate(ROOT, workflows)
        errors = [p.message for p in problems if p.level == "error"]
        self.assertEqual(errors, [])
        self.assertGreater(len(workflows), 0)


if __name__ == "__main__":
    unittest.main()
