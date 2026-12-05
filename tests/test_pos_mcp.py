"""Personal-OS MCP query layer: fixtures only, never private data."""
from __future__ import annotations

import asyncio
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from lib.pos_mcp import PersonalOS  # noqa: E402

FIX = ROOT / "tests" / "fixtures" / "pos_mcp"


class PersonalOSTest(unittest.TestCase):
    def setUp(self) -> None:
        self.pos = PersonalOS(FIX)

    def test_get_daily_log(self) -> None:
        out = self.pos.get_daily_log("2026-11-09")
        self.assertEqual(out["frontmatter"]["energy_level"], 6)
        self.assertIn("Fixture log", out["body"])
        self.assertNotIn("body", self.pos.get_daily_log("2026-11-09", include_body=False))

    def test_missing_and_bad_dates(self) -> None:
        with self.assertRaises(FileNotFoundError):
            self.pos.get_daily_log("2026-01-01")
        with self.assertRaises(ValueError):
            self.pos.get_daily_log("../../etc/passwd")

    def test_list_daily_logs_range(self) -> None:
        self.assertEqual(len(self.pos.list_daily_logs("2026-11-01", "2026-11-30")), 1)
        self.assertEqual(self.pos.list_daily_logs("2026-12-01"), [])
        self.assertEqual(self.pos.list_daily_logs()[0]["sleep_hours"], 6.5)

    def test_alerts_shape(self) -> None:
        out = self.pos.list_alerts()
        self.assertEqual(out["logs_considered"], 1)
        self.assertIsInstance(out["alerts"], list)

    def test_weekly_score_incomplete_without_full_week(self) -> None:
        out = self.pos.weekly_score("2026-11-12")
        self.assertEqual(out["week_monday"], "2026-11-09")
        self.assertEqual(out["days_logged"], 1)
        self.assertFalse(out["complete"])
        self.assertEqual(set(out["dimensions"]), {"Output", "Health", "Mental", "Habits"})

    def test_decisions(self) -> None:
        self.assertEqual(len(self.pos.list_decisions("open")), 1)
        self.assertEqual(self.pos.list_decisions("closed"), [])
        self.assertEqual(self.pos.get_decision("2026-11-09-sample")["frontmatter"]["category"], "finance")

    def test_name_traversal_rejected(self) -> None:
        for bad in ("../daily/2026-11-09", "..", "a/b", ".hidden"):
            with self.assertRaises((ValueError, FileNotFoundError)):
                self.pos.get_decision(bad)
            with self.assertRaises((ValueError, FileNotFoundError)):
                self.pos.get_report(bad)

    def test_reports_profile_thresholds(self) -> None:
        self.assertEqual(self.pos.list_reports(), ["2026-11-09-sample.md"])
        self.assertIn("Fixture report", self.pos.get_report("2026-11-09-sample"))
        self.assertIn("Fixture profile", self.pos.get_profile())
        self.assertTrue(self.pos.get_thresholds()["owner_configured"])


class ServerRegistrationTest(unittest.TestCase):
    def test_tools_resources_prompts_registered(self) -> None:
        import personal_os_mcp as srv

        tools = {t.name for t in asyncio.run(srv.mcp.list_tools())}
        self.assertEqual(tools, {
            "get_daily_log", "list_daily_logs", "list_alerts", "weekly_score", "get_thresholds",
            "list_decisions", "get_decision", "list_reports", "get_report"})
        self.assertTrue(all(t.annotations and t.annotations.readOnlyHint
                            for t in asyncio.run(srv.mcp.list_tools())))
        self.assertEqual({str(r.uri) for r in asyncio.run(srv.mcp.list_resources())},
                         {"personal-os://profile", "personal-os://thresholds"})
        self.assertEqual([p.name for p in asyncio.run(srv.mcp.list_prompts())], ["weekly_review"])


if __name__ == "__main__":
    unittest.main()
