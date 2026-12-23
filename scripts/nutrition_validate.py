#!/usr/bin/env python3
"""Validate datasets/nutrition/**/*.yaml against datasets/nutrition/schema.yaml.

Structure only: required fields, enum membership, id uniqueness, price
food_id references, RDA coverage. Macro/cost arithmetic lives in
scripts/lib/nutrition/query.py, not here.

Run: make nutrition-validate (exit 0 = valid, 1 = at least one error; all
errors are printed, not just the first).
"""
from __future__ import annotations

import csv
import sys
from datetime import date
from pathlib import Path
from typing import Any

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib.nutrition.loader import DEFAULT_DATASET_DIR  # noqa: E402


def _load_dir(dir_path: Path) -> list[dict[str, Any]]:
    records: list[dict[str, Any]] = []
    if not dir_path.exists():
        return records
    for f in sorted([*dir_path.glob("*.yaml"), *dir_path.glob("*.yml")]):
        doc = yaml.safe_load(f.read_text(encoding="utf-8"))
        if isinstance(doc, list):
            records.extend({**r, "_file": f.name} for r in doc)
    return records


def validate(dataset_dir: Path = DEFAULT_DATASET_DIR) -> tuple[list[str], int, int]:
    schema = yaml.safe_load((dataset_dir / "schema.yaml").read_text(encoding="utf-8"))
    rda = yaml.safe_load((dataset_dir / "rda_reference.yaml").read_text(encoding="utf-8"))
    foods = _load_dir(dataset_dir / "foods")
    prices = _load_dir(dataset_dir / "prices")
    errors: list[str] = []

    food_schema = schema["food"]
    known = {"id", "_file", *food_schema["required"], *food_schema["macro_fields"],
             *food_schema["optional_fields"]}

    def check_required(rec: dict, required: list[str], label: str) -> None:
        for field in required:
            if rec.get(field) is None:
                errors.append(f'{label}: missing required field "{field}"')

    seen: dict[str, str] = {}
    for f in foods:
        fid = f.get("id")
        if fid:
            if fid in seen:
                errors.append(f'foods: duplicate id "{fid}" (in {f["_file"]} and {seen[fid]})')
            else:
                seen[fid] = f["_file"]
    food_ids = set(seen)

    for f in foods:
        label = f'foods/{f["_file"]}#{f.get("id", "?")}'
        check_required(f, food_schema["required"], label)
        basis = f.get("basis")
        if basis is not None and basis not in schema["basis_enum"]:
            errors.append(f'{label}: "{basis}" is not one of {schema["basis_enum"]}')
        if basis not in food_schema["macro_required_unless_basis"]:
            check_required(f, food_schema["macro_fields"], label)
        if basis == "1_serving" and "serving_g" not in f:
            errors.append(f'{label}: basis "1_serving" requires "serving_g"')
        for key in f:
            if key not in known:
                errors.append(f'{label}: unknown field "{key}" '
                              "(typo, or missing from schema.yaml's food.optional_fields)")

    for field in food_schema["micronutrient_fields"]:
        if rda.get(field) is None:
            errors.append(f'rda_reference.yaml: missing entry for micronutrient field "{field}"')

    for p in prices:
        label = f'prices/{p["_file"]}#{p.get("food_id", "?")}'
        check_required(p, schema["price"]["required"], label)
        if p.get("food_id") and p["food_id"] not in food_ids:
            errors.append(f'{label}: references unknown food_id "{p["food_id"]}"')

    errors.extend(_validate_market(dataset_dir, schema, food_ids))
    return errors, len(foods), len(prices)


def _validate_market(dataset_dir: Path, schema: dict, food_ids: set[str]) -> list[str]:
    """products/*.yaml and market_prices/*.csv; both are optional."""
    errors: list[str] = []
    spec = schema.get("product")
    products = _load_dir(dataset_dir / "products")
    seen: set[str] = set()
    for p in products:
        label = f'products/{p["_file"]}#{p.get("id", "?")}'
        for field in spec["required"]:
            if p.get(field) is None:
                errors.append(f'{label}: missing required field "{field}"')
        if p.get("id") in seen:
            errors.append(f"{label}: duplicate id")
        seen.add(p.get("id"))
        for field in ("basis", "review_status"):
            if p.get(field) is not None and p[field] not in spec[f"{field}_enum"]:
                errors.append(f'{label}: {field} "{p[field]}" is not one of {spec[f"{field}_enum"]}')
        known = {"_file", *spec["required"], *spec["number_fields"], *spec["optional_fields"]}
        errors.extend(f'{label}: unknown field "{k}"' for k in p if k not in known)
        for field in spec["number_fields"]:
            value = p.get(field)
            if value is not None and (isinstance(value, bool) or not isinstance(value, (int, float)) or value < 0):
                errors.append(f"{label}: {field} must be a number >= 0")

    price_spec = schema.get("market_price")
    for f in sorted((dataset_dir / "market_prices").glob("*.csv")):
        with f.open(encoding="utf-8", newline="") as handle:
            reader = csv.DictReader(handle)
            if reader.fieldnames != price_spec["columns"]:
                errors.append(f"market_prices/{f.name}: columns differ from schema.yaml")
                continue
            for n, row in enumerate(reader, 2):
                label = f"market_prices/{f.name}:{n}"
                errors.extend(f'{label}: missing "{c}"' for c in price_spec["required"] if not row[c])
                if row["product_id"] and row["product_id"] not in seen:
                    errors.append(f'{label}: unknown product_id "{row["product_id"]}"')
                if row["food_id"] and row["food_id"] not in food_ids:
                    errors.append(f'{label}: unknown food_id "{row["food_id"]}"')
                try:
                    date.fromisoformat(row["date"])
                    if float(row["price_myr"]) <= 0 or float(row["pack_size"]) <= 0:
                        raise ValueError
                except ValueError:
                    errors.append(f"{label}: bad date, price_myr or pack_size")
    return errors


def main() -> int:
    errors, n_foods, n_prices = validate()
    if errors:
        print(f"✖ {len(errors)} nutrition dataset error(s):\n", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1
    print(f"✔ nutrition dataset valid: {n_foods} foods, {n_prices} prices.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
