"""datasets/malaysia-work: every record follows schema.yaml, and no two records of one id cover the same day."""
from __future__ import annotations

import unittest
from datetime import date
from pathlib import Path

import yaml

DATA = Path(__file__).resolve().parents[1] / "datasets" / "malaysia-work"


def problems(records: list[dict], schema: dict) -> list[str]:
    out = []
    known = {*schema["required"], *schema["optional"]}
    for r in records:
        label = f"{r.get('id')} from {r.get('from')}"
        out += [f"{label}: missing {k}" for k in schema["required"] if r.get(k) in (None, "")]
        out += [f"{label}: unknown field {k}" for k in r if k not in known]
        out += [f"{label}: {k} is not a date" for k in ("from", "to", "checked", "recheck") if k in r and not isinstance(r[k], date)]
        if r.get("confidence") not in schema["confidence"]:
            out.append(f"{label}: confidence {r.get('confidence')!r}")
    if out:
        return out
    ordered = sorted(records, key=lambda r: (r["id"], r["from"]))
    for a, b in zip(ordered, ordered[1:]):
        if a["id"] == b["id"] and a.get("to", date.max) >= b["from"]:
            out.append(f"{a['id']}: the record from {a['from']} overlaps the one from {b['from']}")
    for r in records:
        if r["id"] == "public_holidays":
            spec = schema["holiday"]
            for h in r["value"]:
                if set(spec["required"]) - set(h) or set(h) - {*spec["required"], *spec["optional"]}:
                    out.append(f"holiday {h.get('date')}: wrong fields")
                elif not r["from"] <= h["date"] <= r["to"] or (h["states"] != "all" and set(h["states"]) - set(spec["states"])):
                    out.append(f"holiday {h['date']}: date or states")
    return out


class MalaysiaWorkTests(unittest.TestCase):
    def setUp(self):
        self.schema = yaml.safe_load((DATA / "schema.yaml").read_text(encoding="utf-8"))
        self.records = [r for f in sorted(DATA.glob("*.yaml")) if f.name != "schema.yaml"
                        for r in yaml.safe_load(f.read_text(encoding="utf-8"))]

    def test_dataset_is_valid(self):
        self.assertGreater(len(self.records), 20)
        self.assertEqual(problems(self.records, self.schema), [])

    def test_missing_source_and_overlap_are_reported(self):
        good = {"id": "x", "title": "t", "value": 1, "from": date(2026, 1, 1), "confidence": "official", "source": "s", "checked": date(2026, 1, 1)}
        self.assertIn("missing source", problems([{**good, "source": ""}], self.schema)[0])
        self.assertIn("overlaps", problems([good, {**good, "from": date(2027, 1, 1)}], self.schema)[0])


if __name__ == "__main__":
    unittest.main()
