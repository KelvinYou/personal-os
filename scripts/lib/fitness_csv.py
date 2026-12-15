"""Date-indexed fitness tables shared by daily log readers and the COROS importer."""

import csv
import fcntl
from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryDirectory

from .schema import Activity, DailyLog, Readiness, Sleep, Training

TABLES = {
    "sleep": Sleep,
    "readiness": Readiness,
    "training": Training,
    "activities": Activity,
}


@contextmanager
def locked(folder, exclusive=False):
    import os

    fd = os.open(folder, os.O_RDONLY)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX if exclusive else fcntl.LOCK_SH)
        yield
    finally:
        os.close(fd)


def read_tables(folder):
    present = {name for name in TABLES if (folder / f"{name}.csv").exists()}
    if present and present != set(TABLES):
        raise ValueError(f"Incomplete fitness tables in {folder}")
    records = {}
    for name, model in TABLES.items():
        path = folder / f"{name}.csv"
        if not path.exists():
            continue
        with path.open(newline="", encoding="utf-8") as stream:
            rows = csv.DictReader(stream)
            if rows.fieldnames != ["date", "coros_synced", *model.model_fields]:
                raise ValueError(f"Invalid header in {path}")
            for row in rows:
                day = row.pop("date")
                marker = row.pop("coros_synced")
                record = records.setdefault(
                    day, {"date": day, "coros_synced": marker or None}
                )
                if (
                    (marker or None) != record["coros_synced"]
                    or None in row
                    or None in row.values()
                ):
                    raise ValueError(f"Inconsistent row in {path} on {day}")
                values = {k: v for k, v in row.items() if v != ""}
                if name == "activities":
                    record.setdefault(name, []).append(values)
                elif name in record:
                    raise ValueError(f"Duplicate {name} on {day}")
                else:
                    record[name] = values
    return {day: DailyLog.model_validate(record) for day, record in records.items()}


@lru_cache(maxsize=4)
def _cached(folder, signature):
    return read_tables(folder)


def fitness_index(daily):
    folder = daily.parent / "fitness"
    if not folder.is_dir():
        return {}
    with locked(folder):
        signature = tuple(
            (p.name, p.stat().st_mtime_ns, p.stat().st_ino)
            for p in sorted(folder.glob("*.csv"))
        )
        return _cached(folder, signature)


def publish(folder, records):
    """Caller holds the exclusive lock. Validate every staged table before replacing files."""
    with TemporaryDirectory(dir=folder) as tmp:
        stage = Path(tmp)
        for name, model in TABLES.items():
            with (stage / f"{name}.csv").open(
                "w", newline="", encoding="utf-8"
            ) as stream:
                writer = csv.DictWriter(
                    stream,
                    fieldnames=["date", "coros_synced", *model.model_fields],
                    lineterminator="\n",
                )
                writer.writeheader()
                for day, record in sorted(records.items()):
                    block = getattr(record, name)
                    for item in block if name == "activities" else [block]:
                        if (
                            item.model_dump(exclude_none=True)
                            or (name == "sleep" and record.coros_synced is not None)
                            or name == "activities"
                        ):
                            writer.writerow(
                                {
                                    "date": day,
                                    "coros_synced": record.coros_synced,
                                    **item.model_dump(),
                                }
                            )
        if read_tables(stage) != records:
            raise ValueError("Fitness CSV round trip failed")
        replaced = {}
        try:
            for path in stage.glob("*.csv"):
                dest = folder / path.name
                old = dest.read_bytes() if dest.exists() else None
                if old != path.read_bytes():
                    replaced[dest] = old
                    path.replace(dest)
        except BaseException:
            for dest, old in replaced.items():
                if old is None:
                    dest.unlink(missing_ok=True)
                else:
                    dest.write_bytes(old)
            raise
