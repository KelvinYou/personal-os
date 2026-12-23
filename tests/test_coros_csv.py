"""COROS response parsing (scripts/coros_csv.py). No network: responses are inline."""

import sys
import unittest
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

import coros_csv  # noqa: E402

DAY = date(2026, 12, 17)


def responses():
    return {
        "overview": "2026-12-17\nMain Sleep (asleep): 7h 30min\nNaps Total: 0 min",
        "health": "--- 20261217 ---\nTest RHR: 56 bpm\nSleep Summary:\n  Deep: 1h 49min | Awake: 4 min",
        "hrv": "2026-12-17:\n  HRV Avg: 56 ms\n  Baseline: 55 ms",
        "training": "2026-12-17\nShort-Term Load: 23\nLong-Term Load: 30\nLoad Ratio: 0.76",
        "sports": "Sport Records — 2026-12-17 to 2026-12-17 (1 records)\n\n"
        "1. Strength — 2026-12-17\n   LabelId: 1 | SportType: 402",
        "details": {"1": "Workout Time: 38:32\nAverage Heart Rate: 127 bpm\nTraining Load: 37"},
    }


class ParseTest(unittest.TestCase):
    def test_current_tool_output_fills_every_block(self):
        row = coros_csv.parse(responses(), DAY, DAY)[str(DAY)]
        self.assertEqual(row["readiness"], {"rhr": 56, "hrv": 56, "hrv_baseline": 55, "ati": 23.0, "cti": 30.0, "load_ratio": 0.76})
        self.assertEqual(row["sleep"]["duration"], 7.5)
        self.assertEqual(row["sleep"]["deep_min"], 109)
        self.assertEqual(row["activities"][0]["training_load"], 37.0)

    def test_server_url_is_passed_with_the_tool_override(self):
        command = coros_csv.codex_command()
        self.assertTrue(any(a.startswith("mcp_servers.coros.url=") for a in command))


if __name__ == "__main__":
    unittest.main()
