"""Skill cheat sheet stays complete and in sync (scripts/skills_cheatsheet.py)."""
from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import skills_cheatsheet as sc  # noqa: E402


class RepoCheatSheet(unittest.TestCase):
    def test_source_is_valid(self):
        self.assertEqual(sc.validate(sc.load(), sc.repo_skills()), [])

    def test_markdown_in_sync(self):
        self.assertEqual(
            sc.OUTPUT.read_text(encoding="utf-8"),
            sc.render(sc.load()),
            "docs/skills-cheatsheet.md is stale; run `make skills-cheatsheet`",
        )


class Validation(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        (self.root / "docs").mkdir()
        (self.root / "docs" / "guide.md").write_text("x")

    def tearDown(self):
        self.tmp.cleanup()

    def check(self, entries, skills=frozenset({"a"})):
        return sc.validate({"groups": [{"title": "g", "entries": entries}]}, set(skills), self.root)

    def test_valid(self):
        self.assertEqual(self.check([{"skill": "a", "when": "w", "see": ["docs/guide.md#h"]}]), [])

    def test_missing_repo_skill(self):
        self.assertIn("a: repo skill missing from cheat sheet", self.check([]))

    def test_unknown_skill_needs_global(self):
        errors = self.check([{"skill": "a", "when": "w"}, {"skill": "zz", "when": "w"}])
        self.assertTrue(any(e.startswith("zz: not in") for e in errors))
        self.assertEqual(self.check([{"skill": "a", "when": "w"}, {"skill": "zz", "global": True, "when": "w"}]), [])

    def test_duplicate_and_bad_refs(self):
        errors = self.check([
            {"skill": "a", "when": "w", "see": ["docs/nope.md"]},
            {"skill": "a", "when": "w"},
            {"when": "w", "see": ["data/private.md"]},
            {"when": "w"},
        ])
        self.assertIn("a: listed 2 times", errors)
        self.assertTrue(any("does not exist" in e for e in errors))
        self.assertTrue(any("private data/" in e for e in errors))
        self.assertTrue(any("needs a `skill` or `see`" in e for e in errors))

    def test_render_links_relative_to_docs(self):
        md = sc.render({"groups": [{"title": "g", "entries": [
            {"skill": "a", "when": "w", "see": ["docs/x.md", "reports/y.md"]},
        ]}]})
        self.assertIn("[`x.md`](x.md)", md)
        self.assertIn("[`y.md`](../reports/y.md)", md)


if __name__ == "__main__":
    unittest.main()
