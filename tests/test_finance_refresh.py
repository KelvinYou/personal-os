"""Tests for scripts/finance_refresh.py and finance_edit.liability_set.

Runs against tmp copies of tests/fixtures/finance/*.yaml; never touches real data.
"""
from __future__ import annotations

import shutil
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import finance_edit as fe  # noqa: E402
import finance_refresh as fr  # noqa: E402

FIXTURES = ROOT / "tests" / "fixtures" / "finance"
CARD = "\nliabilities:\n  card:\n    type: credit_card\n    outstanding: 100.0\n    as_of: 2026-08-01\n"


class RefreshTestCase(unittest.TestCase):
    def setUp(self) -> None:
        d = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, d, ignore_errors=True)
        self.savings = d / "savings.yaml"
        self.portfolio = d / "portfolio.yaml"
        self.savings.write_text((FIXTURES / "savings.yaml").read_text() + CARD)
        shutil.copy(FIXTURES / "portfolio.yaml", self.portfolio)

    def load(self, path: Path) -> dict:
        return yaml.safe_load(path.read_text())

    def holding(self, symbol: str) -> dict | None:
        doc = self.load(self.portfolio)
        rows = (doc.get("us_holdings") or []) + (doc.get("my_holdings") or [])
        return next((h for h in rows if h["symbol"] == symbol), None)

    def test_template_lists_every_account_and_liability_and_parses(self):
        text = fr.render_template(self.load(self.savings), self.load(self.portfolio), date(2026, 12, 5))
        data = yaml.safe_load(text)
        self.assertEqual(set(data["balances"]), set(self.load(self.savings)["accounts"]))
        self.assertIn("card", data["liabilities"])
        self.assertNotIn("locked_fd", data["rates"])  # FD rates are contracted
        self.assertEqual(data["trades"], [])
        # An untouched template applies as a no-op.
        self.assertEqual(fr.apply_refresh(data, self.savings, self.portfolio), [])

    def test_balances_rates_and_debt_apply_with_observed_date(self):
        log = fr.apply_refresh(
            {
                "date": date(2026, 12, 5),
                "balances": {"capped_mmf": 19000.5, "roomy_wallet": None},
                "rates": {"capped_mmf": 3.1},
                "liabilities": {"card": {"outstanding": 617.79, "payment_due_date": date(2026, 12, 20)}},
            },
            self.savings,
            self.portfolio,
        )
        acct = self.load(self.savings)["accounts"]
        self.assertEqual(acct["capped_mmf"]["balance"], 19000.5)
        self.assertEqual(acct["capped_mmf"]["rate"], 3.1)
        self.assertEqual(acct["roomy_wallet"]["balance"], 500.0)  # blank = unchanged
        card = self.load(self.savings)["liabilities"]["card"]
        self.assertEqual(card["outstanding"], 617.79)
        self.assertEqual(card["as_of"], date(2026, 12, 5))
        self.assertEqual(card["payment_due_date"], date(2026, 12, 20))
        self.assertEqual(len(log), 4)

    def test_buy_recomputes_average_and_full_sell_removes(self):
        before = self.holding("PIPED")
        cost = "avg_cost_usd" if "avg_cost_usd" in before else "avg_cost"
        market = "US" if cost == "avg_cost_usd" else "MY"
        s, a = float(before["shares"]), float(before[cost])
        fr.apply_refresh(
            {"trades": [{"market": market, "symbol": "PIPED", "side": "buy", "shares": s, "price": a + 2}]},
            self.savings, self.portfolio,
        )
        after = self.holding("PIPED")
        self.assertEqual(float(after["shares"]), 2 * s)
        self.assertAlmostEqual(float(after[cost]), a + 1, places=4)
        fr.apply_refresh(
            {"trades": [{"market": market, "symbol": "PIPED", "side": "sell", "shares": 2 * s, "price": 1}]},
            self.savings, self.portfolio,
        )
        self.assertIsNone(self.holding("PIPED"))

    def test_bad_input_raises_before_any_ambiguity(self):
        cases = [
            {"balances": {"no_such_account": 1}},
            {"balances": {"capped_mmf": "lots"}},
            {"liabilities": {"card": {"principal": 1}}},
            {"trades": [{"market": "US", "symbol": "NOPE", "side": "sell", "shares": 1, "price": 1}]},
            {"surprise": 1},
        ]
        for data in cases:
            with self.subTest(data=data), self.assertRaises((fr.RefreshError, fe.EditError)):
                fr.apply_refresh(data, self.savings, self.portfolio)


class LiabilitySetTest(RefreshTestCase):
    def test_outstanding_without_as_of_is_rejected(self):
        doc = self.load(self.savings)
        doc["liabilities"]["card"].pop("as_of")
        doc["liabilities"]["card"].pop("outstanding")
        self.savings.write_text(yaml.safe_dump(doc))
        with self.assertRaises(Exception):
            fe.liability_set("card", ["outstanding=5"], path=self.savings)

    def test_unknown_liability_and_field(self):
        with self.assertRaises(fe.EditError):
            fe.liability_set("nope", ["outstanding=5", "as_of=2026-12-05"], path=self.savings)
        with self.assertRaises(fe.EditError):
            fe.liability_set("card", ["principal=5"], path=self.savings)


if __name__ == "__main__":
    unittest.main()
