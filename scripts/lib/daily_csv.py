"""CSV storage for manual daily observations and notes."""

import csv
import json
from functools import lru_cache
from pathlib import Path
from tempfile import NamedTemporaryFile

from .fitness_csv import TABLES
from .schema import DailyLog

NAME = "observations.csv"
FIELDS = [
    name for name in DailyLog.model_fields if name not in {*TABLES, "coros_synced"}
]
HEADER = [*FIELDS, "notes"]
STRUCTURED = {"adherence", "body", "daily_spend"}


@lru_cache(maxsize=4)
def _read(path, signature):
    records = {}
    with path.open(newline="", encoding="utf-8") as stream:
        reader = csv.DictReader(stream)
        if reader.fieldnames != HEADER:
            raise ValueError(f"Invalid columns in {path}")
        for row in reader:
            if None in row or None in row.values():
                raise ValueError(f"Invalid row in {path}")
            notes = row.pop("notes")
            for key in STRUCTURED:
                row[key] = json.loads(row[key]) if row[key] else None
            log = DailyLog.model_validate(
                {k: v for k, v in row.items() if v not in ("", None)}
            )
            day = log.date.isoformat()
            if day in records:
                raise ValueError(f"Duplicate date {day} in {path}")
            records[day] = (log, notes)
    return records


def observations(folder):
    path = folder / NAME
    if not path.is_file():
        return {}
    stat = path.stat()
    return _read(path, (stat.st_ino, stat.st_mtime_ns))


def save(folder, records):
    folder.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(
        mode="w", newline="", encoding="utf-8", dir=folder, delete=False
    ) as stream:
        temporary = Path(stream.name)
        try:
            writer = csv.DictWriter(stream, HEADER)
            writer.writeheader()
            for _, (log, notes) in sorted(records.items()):
                row = log.model_dump(
                    mode="json", include=set(FIELDS), exclude_none=True
                )
                for key in STRUCTURED & row.keys():
                    row[key] = json.dumps(row[key], ensure_ascii=False)
                writer.writerow({**row, "notes": notes})
            stream.close()
            temporary.replace(folder / NAME)
        finally:
            temporary.unlink(missing_ok=True)
