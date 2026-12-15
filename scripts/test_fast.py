"""Fast inner-loop test run: Python unit tests only, no web/mermaid/kb gates.

Usage (no make needed):
    .venv/bin/python3 scripts/test_fast.py                  # all tests/test_*.py
    .venv/bin/python3 scripts/test_fast.py wealth office    # files matching names
    .venv/bin/python3 scripts/test_fast.py -k ladder        # unittest name filter

"Done" still means the full `make test` passes; this is for iterating.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TESTS = ROOT / "tests"


def main(argv: list[str]) -> int:
    sys.path.insert(0, str(ROOT))
    names: list[str] = []
    filters: list[str] = []
    it = iter(argv)
    for arg in it:
        if arg == "-k":
            filters.append(next(it, ""))
        else:
            names.append(arg)

    loader = unittest.TestLoader()
    if filters:
        loader.testNamePatterns = [f"*{f}*" for f in filters if f]

    if names:
        files = sorted(
            {p for n in names for p in TESTS.glob(f"test_*{n.removeprefix('test_').removesuffix('.py')}*.py")}
        )
        if not files:
            print(f"[Status: Error] no tests/test_*.py matches {names}")
            return 2
        suite = unittest.TestSuite(
            loader.loadTestsFromName(f"tests.{p.stem}") for p in files
        )
        print("[test-fast] " + ", ".join(p.name for p in files))
    else:
        suite = loader.discover(str(TESTS), top_level_dir=str(ROOT))

    result = unittest.TextTestRunner(verbosity=1).run(suite)
    return 0 if result.wasSuccessful() else 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
