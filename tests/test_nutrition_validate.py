from __future__ import annotations

import sys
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


if __name__ == "__main__":
    unittest.main()
