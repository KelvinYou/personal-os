"""Tests for scripts/lib/nutrition — deterministic fixtures, no real dataset.

Meal-template support (meal_lookup/search_meals, basis-conversion paths) was
removed 2026-08-24 along with datasets/nutrition/meals/ — see
the current read contract. Only food_lookup
remains.
"""
from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from lib.nutrition import NutritionDataError, NutritionSourceMissing, food_lookup, load_dataset, product_lookup  # noqa: E402
from lib.nutrition.loader import DEFAULT_DATASET_DIR  # noqa: E402

FIXTURE_DIR = ROOT / "tests" / "fixtures" / "nutrition"


class NutritionAdapterTests(unittest.TestCase):
    def setUp(self):
        self.dataset = load_dataset(FIXTURE_DIR)

    def test_missing_dataset_dir_raises_source_missing(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(NutritionSourceMissing):
                load_dataset(Path(tmp) / "does-not-exist")

    def test_food_lookup_basic(self):
        f = food_lookup(self.dataset, "fixture_chicken_raw")
        self.assertEqual(f["macros"]["protein_g"], 20)
        self.assertEqual(f["price"], "RM1.5 / 100g")

    def test_food_lookup_unknown_id_raises(self):
        with self.assertRaises(NutritionDataError):
            food_lookup(self.dataset, "does_not_exist")

    def test_food_lookup_supplement_has_no_macros(self):
        f = food_lookup(self.dataset, "fixture_creatine")
        self.assertIsNone(f["macros"]["protein_g"])

    def test_food_lookup_no_price_record(self):
        f = food_lookup(self.dataset, "fixture_beef_no_yield")
        self.assertIsNone(f["price"])

    def test_real_dataset_loads_if_checked_out(self):
        """Smoke test against the real tracked dataset."""
        self.assertTrue(DEFAULT_DATASET_DIR.exists(), "datasets/nutrition missing")
        dataset = load_dataset()
        self.assertGreater(len(dataset["foods"]), 0)
        for food_id in dataset["foods"]:
            food_lookup(dataset, food_id)  # must not raise for any real food record

    def test_product_lookup_newest_price_per_store_and_protein_cost(self):
        row = {"product_id": "p", "regular_price_myr": "", "pack_unit": "g"}
        dataset = {"products": {"p": {"id": "p", "protein_g": 5}}, "market_prices": [
            {**row, "store": "a", "date": "2026-01-01", "price_myr": "1", "pack_size": "200"},
            {**row, "store": "a", "date": "2026-02-01", "price_myr": "4", "pack_size": "200"},
            {**row, "store": "b", "date": "2026-02-01", "price_myr": "3", "pack_size": "200"},
            {**row, "product_id": "other", "store": "c", "date": "2026-02-01", "price_myr": "1", "pack_size": "1"}]}
        prices = product_lookup(dataset, "p")["prices"]
        self.assertEqual([(r["store"], r["rm_per_10g_protein"]) for r in prices], [("b", 3.0), ("a", 4.0)])
        with self.assertRaises(NutritionDataError):
            product_lookup(dataset, "missing")


if __name__ == "__main__":
    unittest.main()
