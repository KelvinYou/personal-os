"""Exercise remote sync preflight against temporary local Git repositories."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / ".agents/skills/repo-orchestrator/scripts/remote_sync_preflight.py"


def git(path, *args):
    return subprocess.check_output(["git", "-C", str(path), *args], stderr=subprocess.DEVNULL)


class RemoteSyncPreflightTest(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.home = Path(temporary.name)
        self.remote = self.home / "remote"
        self.repo = self.home / "workspace"
        git(self.home, "init", "-b", "main", str(self.remote))
        git(self.remote, "config", "user.name", "Fixture")
        git(self.remote, "config", "user.email", "fixture@example.invalid")
        (self.remote / "staged.txt").write_text("base\n")
        (self.remote / "unstaged.txt").write_text("base\n")
        git(self.remote, "add", "staged.txt", "unstaged.txt")
        git(self.remote, "commit", "-m", "base")
        git(self.home, "clone", str(self.remote), str(self.repo))

    def preflight(self, *args):
        output = subprocess.check_output([sys.executable, str(SCRIPT), str(self.repo), *args], text=True)
        return {row["repo"]: row for row in map(json.loads, output.splitlines()[1:])}

    def test_fetch_reports_staged_unstaged_and_untracked_overlap(self):
        (self.repo / "data").mkdir()
        (self.repo / "staged.txt").write_text("staged edit\n")
        git(self.repo, "add", "staged.txt")
        (self.repo / "unstaged.txt").write_text("unstaged edit\n")
        (self.repo / "collision").mkdir()
        (self.repo / "collision/child.txt").write_text("untracked edit\n")
        (self.remote / "staged.txt").write_text("upstream edit\n")
        (self.remote / "unstaged.txt").write_text("another upstream edit\n")
        (self.remote / "collision").write_text("upstream file\n")
        git(self.remote, "add", "staged.txt", "unstaged.txt", "collision")
        git(self.remote, "commit", "-m", "upstream")
        head = git(self.repo, "rev-parse", "HEAD")
        status = git(self.repo, "status", "--porcelain=v1")

        self.assertEqual(self.preflight()["."]["state"], "current")
        rows = self.preflight("--fetch")
        self.assertEqual(rows["data"]["state"], "unavailable")
        self.assertEqual(rows["."]["state"], "overlap")
        self.assertEqual(rows["."]["behind"], 1)
        self.assertEqual(
            {item["path"]: item["status"] for item in rows["."]["paths"]},
            {"staged.txt": "M ", "unstaged.txt": " M", "collision/child.txt": "??"},
        )
        self.assertEqual(git(self.repo, "rev-parse", "HEAD"), head)
        self.assertEqual(git(self.repo, "status", "--porcelain=v1"), status)

    def test_failed_fetch_does_not_report_a_stale_ref_as_current(self):
        git(self.home, "clone", str(self.remote), str(self.repo / "data"))
        git(self.repo / "data", "remote", "set-url", "origin", str(self.home / "missing"))

        rows = self.preflight("--fetch")
        self.assertEqual(rows["."]["state"], "current")
        self.assertEqual(rows["data"], {"repo": "data", "branch": "main", "state": "fetch-failed"})
