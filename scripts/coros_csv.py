"""Refresh the last week via the local Codex OAuth client, without an AI turn."""

import json
import os
import queue
import re
import subprocess
import threading
from datetime import timedelta
from pathlib import Path
from tempfile import NamedTemporaryFile

from lib.clock import now_kl
from lib.fitness_csv import locked, publish, read_tables
from lib.schema import DailyLog

ROOT = Path(__file__).resolve().parents[1]
TOOLS = [
    "querySleepOverview",
    "queryDailyHealthData",
    "queryRestingHeartRate",
    "querySleepHrv",
    "queryTrainingLoadAssessment",
    "querySportRecords",
    "getActivityDetail",
]


def fetch(start, end):
    config = "mcp_servers.coros.enabled_tools=" + json.dumps(TOOLS)
    messages = queue.Queue()
    process = subprocess.Popen(
        ["codex", "app-server", "-c", config],
        cwd=ROOT,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        text=True,
    )

    def receive():
        for line in process.stdout:
            messages.put(json.loads(line))
        messages.put(None)

    threading.Thread(target=receive, daemon=True).start()

    def rpc(method, params):
        print(
            json.dumps({"method": method, "id": 1, "params": params}),
            file=process.stdin,
            flush=True,
        )
        while True:
            message = messages.get(timeout=60)
            if message is None or "error" in message:
                raise RuntimeError(f"Codex failed during {method}. Check COROS OAuth.")
            if message.get("id") == 1 and "result" in message:
                return message["result"]

    def query(tool, arguments):
        result = rpc(
            "mcpServer/tool/call",
            {
                "threadId": thread,
                "server": "coros",
                "tool": tool,
                "arguments": arguments,
            },
        )
        if result.get("isError"):
            raise RuntimeError(tool)
        value = result["content"][0]["text"]
        if value.startswith('"'):
            value = json.loads(value)
        if not value or value.startswith("Sorry"):
            raise RuntimeError(tool)
        return value

    try:
        rpc(
            "initialize",
            {
                "clientInfo": {"name": "personal-os", "version": "1"},
                "capabilities": {"experimentalApi": True},
            },
        )
        print('{"method":"initialized"}', file=process.stdin, flush=True)
        thread = rpc("thread/start", {"cwd": str(ROOT), "ephemeral": True})["thread"][
            "id"
        ]
        period = {
            "startDate": start.strftime("%Y%m%d"),
            "endDate": end.strftime("%Y%m%d"),
        }
        recent = {"days": (end - start).days + 1}
        data = {
            "overview": query("querySleepOverview", period),
            "health": query("queryDailyHealthData", recent),
            "rhr": query("queryRestingHeartRate", recent),
            "hrv": query("querySleepHrv", period).split("Sleep HRV Time Series")[0],
            "training": query("queryTrainingLoadAssessment", recent),
            "sports": query("querySportRecords", dict(**period, limit=50)),
        }
        data["details"] = {
            label: query(
                "getActivityDetail", {"labelId": label, "sportType": int(code)}
            )
            for label, code in re.findall(
                r"LabelId: (\d+) \| SportType: (\d+)", data["sports"]
            )
        }
        return data
    finally:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


def minutes(value):
    match = re.fullmatch(r"(?:(\d+)h )?(\d+)\s*min", value)
    return int(match[1] or 0) * 60 + int(match[2])


def sections(text, pattern):
    parts = re.split(pattern, text, flags=re.MULTILINE)
    return zip(parts[1::2], parts[2::2], strict=True)


def parse(data, start, end):
    days = {
        str(start + timedelta(i)): {
            "sleep": {},
            "readiness": {},
            "training": {},
            "activities": [],
        }
        for i in range((end - start).days + 1)
    }
    for day, block in sections(data["overview"], r"^(20\d\d-\d\d-\d\d)$"):
        sleep = days[day]["sleep"]
        main = re.search(r"^Main Sleep \(asleep\): (.+)$", block, re.MULTILINE)
        nap = re.search(r"^Naps Total(?: \(asleep\))?: (.+)$", block, re.MULTILINE)
        if main:
            sleep["duration"] = round(minutes(main[1]) / 60, 4)
        if nap:
            sleep["nap_min"] = minutes(nap[1])
    for key, block in sections(data["health"], r"^--- (20\d{6}) ---$"):
        day = f"{key[:4]}-{key[4:6]}-{key[6:]}"
        sleep = days[day]["sleep"]
        for stage, value in re.findall(r"(Deep|Light|REM|Awake): ([\dh ]+min)", block):
            sleep[stage.lower() + "_min"] = minutes(value)
        hr = re.search(
            r"Sleep HR: Avg (\d+) bpm \| Min (\d+) bpm \| Max (\d+) bpm", block
        )
        if hr:
            sleep.update(
                zip(("avg_hr", "min_hr", "max_hr"), map(int, hr.groups()), strict=True)
            )
    for day, value in re.findall(r"^(20[\d-]+): (\d+) bpm", data["rhr"], re.MULTILINE):
        days[day]["readiness"]["rhr"] = int(value)
    for day, block in sections(data["hrv"], r"^(20\d\d-\d\d-\d\d):"):
        for label, key in [("HRV Avg", "hrv"), ("Baseline", "hrv_baseline")]:
            match = re.search(label + r": (\d+) ms", block)
            if match:
                days[day]["readiness"][key] = int(match[1])
    for day, block in sections(data["training"], r"^(20\d\d-\d\d-\d\d)$"):
        for label, key in [
            ("Short-Term Load", "ati"),
            ("Long-Term Load", "cti"),
            ("Load Ratio", "load_ratio"),
        ]:
            match = re.search(label + r": ([\d.]+)", block)
            if match:
                days[day]["readiness"][key] = float(match[1])
    sports = data["sports"]
    header = re.search(r"Sport Records — (\S+) to (\S+) \((\d+) records?\)", sports)
    incomplete = (
        not header
        or header.groups() != (str(start), str(end), str(len(data["details"])))
        or len(data["details"]) >= 50
    )
    if incomplete and not re.search(
        r"^No (?:sport |activity )?records found", sports, re.IGNORECASE
    ):
        raise ValueError("Incomplete activity response")
    seen = set()
    for chunk in reversed(re.split(r"^\d+\. ", sports, flags=re.MULTILINE)[1:]):
        name, day = chunk.splitlines()[0].rsplit(" — ", 1)
        label = re.search(r"LabelId: (\d+)", chunk)[1]
        detail = data["details"][label]
        if label in seen or "Status: in progress" in detail:
            raise ValueError("Duplicate or unfinished workout")
        seen.add(label)
        seconds = 0
        for part in re.search(r"Workout Time: ([\d:]+)", detail)[1].split(":"):
            seconds = seconds * 60 + int(part)
        activity = {"type": name, "name": name, "duration_min": round(seconds / 60, 2)}
        for field, title in [
            ("avg_hr", "Average Heart Rate"),
            ("calories", "Calories"),
            ("training_load", "Training Load"),
            ("distance_km", "Distance"),
            ("elevation_m", "Elevation Gain"),
            ("avg_power", "Average Power"),
        ]:
            match = re.search(
                r"^" + title + r": ([\d.]+)(?: bpm| kcal| km| m| W)?$",
                detail,
                re.MULTILINE,
            )
            if match:
                activity[field] = float(match[1])
        days[day]["activities"].append(activity)
    if seen != set(data["details"]):
        raise ValueError("Missing workout details")
    for field, block in [
        ("duration", "sleep"),
        ("hrv", "readiness"),
        ("rhr", "readiness"),
        ("load_ratio", "readiness"),
    ]:
        if not any(field in row[block] for row in days.values()):
            raise ValueError(f"No usable {field} observations")
    return days


def main():
    os.umask(0o077)
    folder = ROOT / "data" / "fitness"
    end = now_kl().date()
    start = end - timedelta(days=6)
    data = fetch(start, end)
    days = parse(data, start, end)
    with locked(folder, True):
        records = read_tables(folder)
        for day, row in days.items():
            previous = records.get(day, DailyLog(date=day))
            values = previous.model_dump()
            for block in ("sleep", "readiness", "training"):
                values[block].update(row[block])
            activities = row["activities"]
            if activities and len(activities) >= len(previous.activities):
                values["activities"] = activities
                if all("training_load" in item for item in activities):
                    values["training"]["today_load"] = sum(
                        item["training_load"] for item in activities
                    )
            if any(row.values()):
                records[day] = DailyLog.model_validate(dict(values, coros_synced=True))
        raw = folder / "raw"
        raw.mkdir(exist_ok=True)
        with NamedTemporaryFile(mode="w", dir=raw, delete=False) as stream:
            json.dump(
                {"retrieved_at": now_kl().isoformat(), "responses": data},
                stream,
                ensure_ascii=False,
                indent=2,
            )
        Path(stream.name).replace(raw / f"{end}.json")
        publish(folder, records)
    print(
        f"{now_kl().isoformat()} refreshed {start} through {end}, {len(data['details'])} workouts"
    )


if __name__ == "__main__":
    main()
