from __future__ import annotations

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import projects  # noqa: E402


class RegistryRulesTests(unittest.TestCase):
    def test_rejects_bad_enum_duplicate_and_missing_path(self):
        rows = [
            {"name": "a", "path": "../nope-xyz", "kind": "mine", "status": "active"},
            {"name": "a", "path": "config", "kind": "own", "status": "live"},
        ]
        text = "\n".join(projects.validate(rows, ROOT))
        for needle in ("kind must be", "status must be", "does not exist", "duplicate name"):
            self.assertIn(needle, text)

    def test_submodule_flag_must_match_gitmodules(self):
        rows = [{"name": "cfg", "path": "config", "kind": "own", "status": "active", "submodule": True}]
        self.assertTrue(any("disagrees" in e for e in projects.validate(rows, ROOT)))

    def test_every_gitmodule_is_registered(self):
        registered = {p["path"] for p in projects.load()}
        self.assertTrue(projects._gitmodule_paths(ROOT) <= registered)


if __name__ == "__main__":
    unittest.main()
