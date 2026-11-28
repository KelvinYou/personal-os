from __future__ import annotations

import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import ui_rework_report  # noqa: E402
from lib.ui_rework import parse_commit, summarise  # noqa: E402


class ParseTests(unittest.TestCase):
    def test_valid_record(self):
        c = parse_commit("a" * 40, "feat(web): x", "2", "Figma")
        self.assertEqual((c.rework, c.route, c.problems), (2, "figma", ()))

    def test_zero_is_a_real_value_not_missing(self):
        self.assertEqual(parse_commit("a", "s", "0", "code").rework, 0)

    def test_missing_is_not_counted_as_zero(self):
        c = parse_commit("a", "s", "", "")
        self.assertIsNone(c.rework)
        self.assertEqual(len(c.problems), 2)

    def test_half_valid_record_is_unusable(self):
        c = parse_commit("a", "s", "1", "sketch")
        self.assertIsNone(c.rework)
        self.assertIsNone(c.route)

    def test_negative_and_repeated_values_are_rejected(self):
        self.assertIsNone(parse_commit("a", "s", "-1", "code").rework)
        self.assertIsNone(parse_commit("a", "s", "1,2", "code").rework)


class SummaryTests(unittest.TestCase):
    def test_mean_per_route_and_missing_listed_separately(self):
        s = summarise([
            parse_commit("1", "a", "0", "figma"),
            parse_commit("2", "b", "2", "figma"),
            parse_commit("3", "c", "3", "code"),
            parse_commit("4", "d", "", ""),
        ])
        self.assertEqual(s.by_route["figma"].mean, 1.0)
        self.assertEqual(s.by_route["code"].mean, 3.0)
        self.assertEqual([c.sha for c in s.missing], ["4"])


class GitReadTests(unittest.TestCase):
    """Real git: proves the trailer format string reads what a commit actually carries."""

    def _git(self, repo, *args):
        subprocess.run(["git", *args], cwd=repo, check=True, capture_output=True)

    def test_reads_trailers_and_only_ui_paths(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            self._git(repo, "init", "-q")
            self._git(repo, "config", "user.email", "t@example.com")
            self._git(repo, "config", "user.name", "t")
            for rel, msg in [
                ("web/components/a.tsx", "feat: a\n\nbody\n\nUI-Rework: 1\nUI-Route: figma"),
                ("web/components/b.tsx", "feat: b"),
                ("web/package.json", "chore: deps"),  # not a UI path
            ]:
                path = repo / rel
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text("x")
                self._git(repo, "add", ".")
                self._git(repo, "commit", "-q", "-m", msg)
            with patch.object(ui_rework_report, "ROOT", repo):
                commits = ui_rework_report.read_commits("1 year ago")
        by_subject = {c.subject: c for c in commits}
        self.assertEqual(set(by_subject), {"feat: a", "feat: b"})
        self.assertEqual((by_subject["feat: a"].rework, by_subject["feat: a"].route), (1, "figma"))
        self.assertIsNone(by_subject["feat: b"].rework)


if __name__ == "__main__":
    unittest.main()
