"""Tests for scripts/verify_hook.py (the "done means checks pass" Stop hook)."""
from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import verify_hook  # noqa: E402


def git(root: Path, *args: str, date: str | None = None) -> None:
    env = {**os.environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t",
           "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t"}
    if date:
        env["GIT_AUTHOR_DATE"] = env["GIT_COMMITTER_DATE"] = date
    subprocess.run(["git", *args], cwd=root, check=True, capture_output=True, env=env)


class RepoCase(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        git(self.root, "init", "-q")
        (self.root / "tests").mkdir()
        (self.root / "tests" / "test_a.py").write_text("def test_a():\n    assert True\n")
        (self.root / "notes.md").write_text("old\n")
        git(self.root, "add", ".")
        # The baseline predates any simulated session start.
        git(self.root, "commit", "-q", "-m", "init", date=f"@{int(time.time()) - 7200} +0000")

    def tearDown(self):
        self._tmp.cleanup()

    def age(self, rel: str, seconds: float) -> None:
        t = time.time() - seconds
        os.utime(self.root / rel, (t, t))


class ChangedFilesTest(RepoCase):
    def test_only_files_touched_since_session_start(self):
        (self.root / "notes.md").write_text("edited before the session\n")
        self.age("notes.md", 3600)
        since = time.time() - 60
        (self.root / "tests" / "test_a.py").write_text("def test_a():\n    assert 1\n")
        (self.root / "scripts").mkdir()
        (self.root / "scripts" / "new.py").write_text("x = 1\n")
        self.assertEqual(verify_hook.changed_files(self.root, since),
                         ["scripts/new.py", "tests/test_a.py"])

    def test_files_committed_during_the_session_still_count(self):
        since = time.time() - 60
        (self.root / "tests" / "test_a.py").write_text("def test_a():\n    assert 2\n")
        git(self.root, "commit", "-q", "-am", "agent commit")
        self.assertIn("tests/test_a.py", verify_hook.changed_files(self.root, since))


class TamperTest(RepoCase):
    def test_flags_skip_added_to_existing_test(self):
        (self.root / "tests" / "test_a.py").write_text(
            "import unittest\n@unittest.skip('flaky')\ndef test_a():\n    assert True\n")
        found = verify_hook.tamper_findings(["tests/test_a.py"], self.root)
        self.assertEqual(len(found), 1)
        self.assertIn("@unittest.skip", found[0])

    def test_flags_only_in_new_untracked_web_test(self):
        (self.root / "web" / "tests").mkdir(parents=True)
        (self.root / "web" / "tests" / "x.test.ts").write_text("it.only('x', () => {})\n")
        found = verify_hook.tamper_findings(["web/tests/x.test.ts"], self.root)
        self.assertEqual(found, ["web/tests/x.test.ts: it.only('x', () => {})"])

    def test_ignores_pre_existing_markers_and_non_test_files(self):
        (self.root / "tests" / "test_b.py").write_text("@pytest.mark.xfail\ndef test_b(): pass\n")
        git(self.root, "add", ".")
        git(self.root, "commit", "-q", "-m", "existing xfail")
        (self.root / "tests" / "test_b.py").write_text(
            "@pytest.mark.xfail\ndef test_b(): pass\n\ndef test_c(): pass\n")
        (self.root / "notes.md").write_text("it.skip( is fine in prose\n")
        self.assertEqual(verify_hook.tamper_findings(["tests/test_b.py", "notes.md"], self.root), [])

    def test_ignores_markers_quoted_inside_strings(self):
        (self.root / "tests" / "test_a.py").write_text(
            'FIXTURE = "@unittest.skip(\'x\')"\nassert "it.only(" in FIXTURE or True\n')
        self.assertEqual(verify_hook.tamper_findings(["tests/test_a.py"], self.root), [])

    def test_flags_playwright_describe_skip(self):
        (self.root / "tests" / "test_a.py").write_text("x = 1\n")
        (self.root / "web" / "tests" / "browser").mkdir(parents=True)
        (self.root / "web" / "tests" / "browser" / "a.spec.ts").write_text(
            "  test.describe.skip('slow', () => {})\n")
        self.assertEqual(len(verify_hook.tamper_findings(["web/tests/browser/a.spec.ts"], self.root)), 1)


class PlanChecksTest(unittest.TestCase):
    def test_routes_by_changed_path(self):
        self.assertEqual(verify_hook.plan_checks(["docs/x.md", "data/a.md"], ROOT), [])
        py = [c.name for c in verify_hook.plan_checks(["scripts/lib/foo.py"], ROOT)]
        self.assertEqual(py, ["python unit tests"])
        self.assertFalse(verify_hook.needs_web("web/public/flows.js"))
        self.assertFalse(verify_hook.needs_web("web/node_modules/a/index.js"))
        self.assertTrue(verify_hook.needs_web("web/app/page.tsx"))
        self.assertFalse(verify_hook.needs_python("repos/ai-stock-analysis/x.py"))


if __name__ == "__main__":
    unittest.main()
