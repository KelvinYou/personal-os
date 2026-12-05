"""Tests for scripts/lib/delivery.py and scripts/delivery_ledger.py (AI delivery ledger)."""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import delivery_ledger  # noqa: E402
from lib.delivery import (BODY_END, FIELD_SEP, RECORD_SEP, WeekStats, markdown,  # noqa: E402
                          parse_git_log, summarise, token_usage)

UTC = timezone.utc


def record(sha, subject, coauthors="", body="", numstat=""):
    return (f"{RECORD_SEP}{sha}{FIELD_SEP}2026-11-10T10:00:00+08:00{FIELD_SEP}{subject}"
            f"{FIELD_SEP}{coauthors}{FIELD_SEP}{body}{BODY_END}\n{numstat}")


class ParseTests(unittest.TestCase):
    def test_classifies_ai_fix_revert_and_size(self):
        text = (record("a" * 40, "feat(web): add page", "Claude Opus 5.5 <noreply@anthropic.com>",
                       numstat="10\t2\tweb/app/page.tsx\n")
                + record("b" * 40, "fix(wealth): rounding", numstat="3\t1\tscripts/x.py\n")
                + record("c" * 40, 'Revert "feat(web): add page"',
                         body="This reverts commit aaaaaaaaaaaa.\n", numstat="2\t10\tweb/app/page.tsx\n"))
        a, b, c = parse_git_log(text)
        self.assertEqual((a.ai, a.fix, a.revert, a.lines), (True, False, False, 12))
        self.assertEqual((b.ai, b.fix, b.revert, b.lines), (False, True, False, 4))
        self.assertTrue(c.revert)

    def test_generated_and_binary_files_do_not_count(self):
        text = record("d" * 40, "chore: regen", numstat=(
            "900\t800\tweb/public/flows.json\n500\t0\tweb/package-lock.json\n"
            "-\t-\tweb/public/assets/model.glb\n4\t0\tMakefile\n"))
        self.assertEqual(parse_git_log(text)[0].lines, 4)

    def test_multiline_body_does_not_break_records(self):
        text = (record("e" * 40, "docs: x", body="line one\n\nline three\n", numstat="1\t0\tREADME.md\n")
                + record("f" * 40, "docs: y", numstat="2\t0\tREADME.md\n"))
        self.assertEqual([c.lines for c in parse_git_log(text)], [1, 2])


class SummaryTests(unittest.TestCase):
    def test_empty_week_is_na_not_zero(self):
        s = summarise([])
        self.assertEqual(s.commits, 0)
        self.assertIsNone(s.ai_share)
        self.assertIsNone(s.median_lines)

    def test_markdown_reports_baseline_mean_and_missing_transcripts(self):
        week = WeekStats(commits=2, ai_commits=1, median_lines=30, max_lines=50)
        base = [WeekStats(commits=4, ai_commits=4), WeekStats(commits=2, ai_commits=0)]
        out = "\n".join(markdown(week, base, "## H"))
        self.assertIn("| Commits (no merges) | 2 | 3.0 |", out)
        self.assertIn("| AI-assisted share | 50% | 50% |", out)
        self.assertIn("transcripts unavailable", out)


class TokenTests(unittest.TestCase):
    def test_dedupes_repeated_usage_lines_and_respects_window(self):
        def line(mid, ts, out, session="s1"):
            return json.dumps({"type": "assistant", "timestamp": ts, "sessionId": session,
                               "message": {"id": mid, "usage": {"input_tokens": 1,
                                           "cache_read_input_tokens": 100, "output_tokens": out}}})
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "s.jsonl"
            p.write_text("\n".join([
                line("m1", "2026-11-10T01:00:00Z", 10),
                line("m1", "2026-11-10T01:00:00Z", 10),   # same message, second content block
                line("m2", "2026-11-11T01:00:00Z", 5, "s2"),
                line("m3", "2026-11-20T01:00:00Z", 999),  # outside the window
                '{"type": "user", "message": {"content": "hi"}}',
                "not json",
            ]))
            out, inp, sessions = token_usage([p], datetime(2026, 11, 10, tzinfo=UTC),
                                             datetime(2026, 11, 17, tzinfo=UTC))
        self.assertEqual((out, inp, sessions), (15, 202, 2))


class GitIntegrationTest(unittest.TestCase):
    def test_week_stats_from_a_real_repository(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            env = {**os.environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t",
                   "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t",
                   "GIT_AUTHOR_DATE": "2026-11-11T10:00:00+00:00",
                   "GIT_COMMITTER_DATE": "2026-11-11T10:00:00+00:00"}
            run = lambda *a: subprocess.run(["git", *a], cwd=root, check=True, capture_output=True, env=env)
            run("init", "-q")
            (root / "a.py").write_text("x = 1\ny = 2\n")
            run("add", ".")
            run("commit", "-q", "-m", "feat: a\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>")
            (root / "a.py").write_text("x = 1\n")
            run("commit", "-qam", "fix: drop y")
            stats = delivery_ledger.week_stats(root, date(2026, 11, 9), UTC, None)
            outside = delivery_ledger.week_stats(root, date(2026, 11, 9) - timedelta(weeks=1), UTC, None)
        self.assertEqual((stats.commits, stats.ai_commits, stats.fixes, stats.max_lines), (2, 1, 1, 2))
        self.assertIsNone(stats.output_tokens)
        self.assertEqual(outside.commits, 0)


if __name__ == "__main__":
    unittest.main()
