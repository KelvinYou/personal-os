"""Create a daily CSV row or append a note read from stdin."""

import argparse
import sys
from datetime import date

from lib.clock import today_kl
from lib.daily_csv import observations, save
from lib.daily_log import DAILY_DIR
from lib.fitness_csv import locked
from lib.schema import DailyLog


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("day", type=date.fromisoformat, nargs="?")
    parser.add_argument("--note", action="store_true", help="Append a note from stdin")
    args = parser.parse_args()
    day = args.day or today_kl()
    note = sys.stdin.read().strip() if args.note else ""
    DAILY_DIR.mkdir(parents=True, exist_ok=True)
    with locked(DAILY_DIR, exclusive=True):
        records = observations(DAILY_DIR).copy()
        key = day.isoformat()
        if key not in records or note:
            log, notes = records.get(key, (DailyLog(date=day), ""))
            records[key] = (log, "\n\n".join(filter(None, (notes, note))))
            save(DAILY_DIR, records)


if __name__ == "__main__":
    main()
