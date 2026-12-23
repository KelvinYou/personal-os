from __future__ import annotations

import subprocess
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from git_hours import MARK, blocked, install  # noqa: E402

CFG = {"workdays": [1, 2, 3, 4, 5], "start": "09:00", "end": "18:00", "days_off": ["2026-12-25"]}


class GitHoursTests(unittest.TestCase):
    def test_window_weekend_and_day_off(self):
        for moment, expected in [("2026-12-22T08:59:59", False), ("2026-12-22T09:00:00", True),
                                 ("2026-12-22T17:59:59", True), ("2026-12-22T18:00:00", False),
                                 ("2026-12-26T11:00:00", False), ("2026-12-25T11:00:00", False)]:
            self.assertEqual(blocked(datetime.fromisoformat(moment), CFG), expected, moment)

    def test_install_keeps_existing_hook_and_is_idempotent(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            subprocess.run(["git", "init", "-q", tmp], check=True)
            hook = repo / ".git/hooks/pre-commit"
            hook.parent.mkdir(exist_ok=True)
            hook.write_text("#!/bin/sh\necho existing\nexit 0\n")
            install(repo)
            install(repo)
            text = hook.read_text()
            self.assertEqual(text.count(MARK), 1)
            self.assertLess(text.index(MARK), text.index("echo existing"))
            self.assertIn(MARK, (repo / ".git/hooks/pre-push").read_text())


if __name__ == "__main__":
    unittest.main()
