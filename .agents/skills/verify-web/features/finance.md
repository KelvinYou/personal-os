# Finance

## Sub-features

- h1 "Financial overview", `Show amounts` / `Hide amounts` privacy toggle, "As of" date.
- `Gross tracked assets` (`#history`) places the current gross balance, after-debt balance,
  annual yield and history in one panel. Partial balances link to the alerts or liabilities.
- `Needs attention · N` (`#attention`): renders `report.attention` from
  `scripts/lib/wealth/attention.py` (missing debt principal, deposit caps ≥ warn threshold,
  maturities, valuation observations); each alert title opens its tab. The Office Finance notice
  shows the first item of the same list.
- History switches between `Trend`, `Monthly change`, and `Records` with a shared `History range`
  select. `Trend` plots all recorded snapshots in the range and lets you inspect their values.
  `Records` shows monthly closing balances and changes.
- `Asset allocation` (`#allocation`) sits beside history on desktop. `All assets` ranks categories
  and `Stocks & ETFs` ranks priced holdings. Both show inline share bars in the same table as the figures.
- `Accounts and activity` tabs (`role=tablist`): Cash & savings (`#cash`: cash totals, account table
  with inline yield bars, maturities, travel wallets), Investments (`#stocks`: table with inline P&L bars), Liabilities
  (`#liabilities`), Journal (`#activity`). A URL hash or in-page link selects the tab.
- Tables are read-only until `Edit accounts` / `Edit holdings`; Actions column and Add appear only then.
- Finance workbench: funding steps, saved monthly allocations, cash scenarios and policy gaps; all calculations live in Python. Records are separate from holdings/journal.
- Spatial entry: Office town → `Finance` tab (`/office?dept=finance`); see [Office](office.md) for its asset/notices desks and durable workbench.

## How to get to it (user POV)

Top nav **Finance** → `/finance`. Server-rendered on every request: runs
`.venv/bin/python3 scripts/wealth_check.py` against private `data/finance/`.

## Driving it with drive.mjs

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route /finance --heading "Financial overview" --click "Monthly change" \
  --click "Stocks & ETFs" --expect-text "Priced holding" \
  --expect-text "Gross tracked assets" --read-only --label finance
```

Proof: h1 and balance panel visible, amounts masked (`••••••`) in `before.png`, monthly view and investment shares in `after.png`. Use `--width 390` to check the stacked layout.
Tabs: `--route "/finance#stocks"` opens Investments; `--click "Edit accounts"` is a read-only toggle (no writes).

## Gotchas

- Privacy: amounts are masked by default. Do not add `--click "Show amounts"` to a captured
  journey; assert structure and percentages instead.
- If `.venv` or `data/` is missing the page shows "Finance data could not be loaded. Run make
  wealth…" — that is the error state working, not a finance proof. `doctor.sh` reports `data/`.
- Hidden tab panels stay in the DOM with `hidden`; `--expect-text` on a non-default tab's text fails
  unless the route hash selects that tab.
- "History unavailable" / "Journal unavailable" cards are per-section error states from
  `loadActivity()`; the rest of the page can still be correct.
