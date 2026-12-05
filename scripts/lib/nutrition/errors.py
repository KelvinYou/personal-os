class NutritionDataError(Exception):
    """Raised for any dataset defect: unknown id, missing price, illegal
    unit/basis, or a piece/serving ingredient that can't be converted to
    grams. Never guessed around; see the nutrition source contract."""


class NutritionSourceMissing(NutritionDataError):
    """Raised when datasets/nutrition is missing.

    The dataset is tracked in this repository, so unlike data/ (owner's private
    directory) there is no graceful-fallback path here.
    """
