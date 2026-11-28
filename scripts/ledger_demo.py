#!/usr/bin/env python3
"""Learning demo: replay data/finance/transactions.jsonl as a double-entry ledger.

Read-only. Shows the four ideas every payments ledger rests on:
  1. every event posts balanced debit/credit lines (per currency)
  2. replaying the same event id twice changes nothing (idempotency)
  3. a trial balance must net to zero, otherwise something is lost
  4. reconciliation: ledger-explained cash movement vs the snapshot delta in history.csv

Run: .venv/bin/python scripts/ledger_demo.py
"""
from __future__ import annotations
import csv
import json
from collections import defaultdict
from decimal import Decimal
from pathlib import Path

FIN = Path(__file__).resolve().parent.parent / "data" / "finance"
TX = FIN / "transactions.jsonl"
HISTORY = FIN / "history.csv"


def postings(tx: dict) -> list[tuple[str, Decimal]]:
    """Return (ledger_account, signed_amount); debit positive, credit negative."""
    amt = Decimal(str(tx["amount"]))
    cash = f"asset:{tx['account']}"
    if tx["kind"] == "expense":
        return [("expense:general", amt), (cash, -amt)]
    if tx["kind"] == "buy":
        return [(f"asset:holding:{tx['symbol']}", amt), (cash, -amt)]
    raise ValueError(f"unmapped kind {tx['kind']!r} in {tx['id']}")


def replay(events: list[dict]) -> dict[tuple[str, str], Decimal]:
    book: dict[tuple[str, str], Decimal] = defaultdict(Decimal)
    seen: set[str] = set()
    for tx in events:
        if tx["id"] in seen:  # idempotency: a retried event is a no-op
            continue
        lines = postings(tx)
        if sum(a for _, a in lines) != 0:  # the invariant
            raise ValueError(f"unbalanced entry {tx['id']}")
        for account, amount in lines:
            book[(tx["currency"], account)] += amount
        seen.add(tx["id"])
    return book


def reconcile(events: list[dict]) -> None:
    """Compare MYR cash movement the ledger explains with the last snapshot delta.

    Only cash is reconciled: stock totals also move with market prices, which no
    transaction explains. recorded_on is the only date every event has.
    """
    rows = list(csv.DictReader(HISTORY.read_text().splitlines()))
    if len(rows) < 2:
        print("\nreconcile: need two history snapshots")
        return
    prev, last = rows[-2], rows[-1]
    actual = Decimal(last["cash_total_myr"]) - Decimal(prev["cash_total_myr"])
    window = [t for t in events if prev["date"] < t["recorded_on"] <= last["date"]]
    explained = sum(
        (a for t in window if t["currency"] == "MYR" for acct, a in postings(t) if acct.startswith("asset:")),
        Decimal(0),
    )
    print(f"\nreconcile cash {prev['date']} -> {last['date']}")
    print(f"  snapshot delta     {actual:>12,.2f}")
    print(f"  ledger explains    {explained:>12,.2f}  ({len(window)} events in window)")
    gap = actual - explained
    print(f"  unexplained        {gap:>12,.2f}  {'OK' if gap == 0 else 'MISSING EVENTS (income, interest, transfers?)'}")


def main() -> int:
    events = [json.loads(line) for line in TX.read_text().splitlines() if line.strip()]
    book = replay(events + events)  # feed everything twice on purpose
    assert book == replay(events), "idempotency broken"
    print(f"{len(events)} events replayed twice -> same result (idempotent)\n")
    for (cur, account), bal in sorted(book.items()):
        print(f"{cur}  {account:<32} {bal:>10,.2f}")
    for cur in sorted({c for c, _ in book}):
        total = sum(b for (c, _), b in book.items() if c == cur)
        print(f"\ntrial balance {cur}: {total} {'OK' if total == 0 else 'BROKEN'}")
    reconcile(events)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
