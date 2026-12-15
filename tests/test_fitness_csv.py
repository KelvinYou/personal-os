import tempfile
import unittest
from datetime import date
from pathlib import Path

from scripts.lib.daily_log import iter_all, iter_week, load
from scripts.lib.fitness_csv import locked, publish, read_tables
from scripts.lib.schema import DailyLog


class FitnessHistory(unittest.TestCase):
    def test_csv_only_day_then_manual_log(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp) / "fitness"
            folder.mkdir()
            daily = Path(tmp) / "daily"
            daily.mkdir()
            day = date(2026, 1, 5)
            log = DailyLog(
                date=day,
                coros_synced=True,
                sleep={"nap_min": 0},
                activities=[{"name": "Run, easy"}, {"name": "Swim"}],
            )
            with locked(folder, True):
                publish(folder, {str(day): log})
                publish(folder, read_tables(folder))
            path = daily / f"{day}.md"
            self.assertEqual(load(path), log)
            self.assertEqual(list(iter_all(daily)), [log])
            self.assertEqual(list(iter_week(day, daily)), [log])
            self.assertFalse(path.exists())
            path.write_text("---\nenergy_level: 7\nsleep:\n  nap_min: 12\n---\nNotes")
            (merged,) = iter_all(daily)
            self.assertEqual(merged.energy_level, 7)
            self.assertEqual(merged.sleep.nap_min, 0)
            self.assertEqual(merged.activities, log.activities)
