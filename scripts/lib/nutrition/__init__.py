"""Deterministic query adapter over the food dataset.

The food dataset is owned by `datasets/nutrition`; this package is the
*only* place that computes cost/price derivations. The validator
(`scripts/nutrition_validate.py`) checks structure only and must never
duplicate this arithmetic.

Meal-template support (meal_lookup/search_meals, ingredient/basis-conversion
math) was removed 2026-08-24 along with datasets/nutrition/meals/ — see
the current read contract in
`.agents/skills/coach-planner/references/nutrition-source.md`.
"""
from .errors import NutritionSourceMissing, NutritionDataError
from .loader import load_dataset
from .query import food_lookup, product_lookup

__all__ = [
    "NutritionSourceMissing",
    "NutritionDataError",
    "load_dataset",
    "food_lookup",
    "product_lookup",
]
