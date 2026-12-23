from __future__ import annotations

import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from nutrition_validate import validate  # noqa: E402


class NutritionValidateTests(unittest.TestCase):
    def test_tracked_dataset_is_valid(self):
        errors, n_foods, _ = validate()
        self.assertEqual(errors, [])
        self.assertGreater(n_foods, 0)

    def test_bad_product_and_price_rows_are_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "nutrition"
            shutil.copytree(ROOT / "datasets" / "nutrition", root)
            (root / "products" / "bad.yaml").write_text("- {id: bad, basis: 1_cup, protein_g: -1}\n")
            with next((root / "market_prices").glob("*.csv")).open("a") as f:
                f.write("2026-13-01,x,,nope,,Bad,1,,1,g,test,\n")
            text = "\n".join(validate(root)[0])
        for expected in ('missing required field "brand"', '"1_cup"', "protein_g must be", 'unknown product_id "nope"', "bad date"):
            self.assertIn(expected, text)


if __name__ == "__main__":
    unittest.main()
