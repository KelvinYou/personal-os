#!/usr/bin/env python3
"""Deterministic query CLI over the datasets/nutrition food dataset.

Usage:
    python3 scripts/nutrition.py food chicken_breast_raw
    python3 scripts/nutrition.py product lo_sam_pressed_tofu_300g
    python3 scripts/nutrition.py products [category]

See `.agents/skills/coach-planner/references/nutrition-source.md` for the
read contract. All cost/price parsing lives in `scripts/lib/nutrition/`;
this file only parses args and formats output.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from lib.nutrition import NutritionDataError, NutritionSourceMissing, food_lookup, load_dataset, product_lookup


def print_food(dataset: dict, food_id: str) -> None:
    f = food_lookup(dataset, food_id)
    print(f"id: {f['id']}")
    print(f"name: {f['name']}")
    print(f"basis: {f['basis']}")
    m = f["macros"]
    print(f"protein: {m['protein_g']}g  carbs: {m['carbs_g']}g  fat: {m['fat_g']}g  sugar: {m['sugar_g']}g")
    print(f"kcal: {m['kcal']}")
    if f["glycemic_index"] is not None:
        print(f"gi: {f['glycemic_index']}")
    print(f"price: {f['price'] or 'n/a'}")
    print(f"source_updated: {f['last_verified']}")
    if f["micronutrients"]:
        print("micronutrients:")
        for key, value in f["micronutrients"].items():
            print(f"  {key}: {value}")
        if f["micronutrient_source"]:
            print(f"micronutrient_source: {f['micronutrient_source']}")


def print_product(dataset: dict, product_id: str) -> None:
    p = product_lookup(dataset, product_id)
    for key, value in p.items():
        if key != "prices":
            print(f"{key}: {', '.join(value) if isinstance(value, list) else value}")
    for r in p["prices"]:
        promo = f" (regular RM{r['regular_price_myr']:.2f})" if r["regular_price_myr"] else ""
        print(f"price: RM{r['price_myr']:.2f}{promo} / {r['pack']} at {r['store']}, {r['date']}; "
              f"RM/10g protein: {r['rm_per_10g_protein'] or 'n/a'}")


def print_products(dataset: dict, category: str | None) -> None:
    for p in dataset["products"].values():
        if category in (None, p["category"]):
            print(f"{p['id']}  [{p['category']}]  protein {p.get('protein_g', 'n/a')}g/{p['basis']}  {p['review_status']}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    p_food = sub.add_parser("food", help="Look up one food record")
    p_food.add_argument("food_id")

    p_product = sub.add_parser("product", help="Look up one branded pack")
    p_product.add_argument("product_id")
    p_products = sub.add_parser("products", help="List branded packs")
    p_products.add_argument("category", nargs="?")

    args = parser.parse_args()

    try:
        dataset = load_dataset()
        if args.command == "food":
            print_food(dataset, args.food_id)
        elif args.command == "product":
            print_product(dataset, args.product_id)
        else:
            print_products(dataset, args.category)
    except (NutritionDataError, NutritionSourceMissing) as e:
        print(f"error: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
