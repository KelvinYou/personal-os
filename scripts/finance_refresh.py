#!/usr/bin/env python3
# flow: wealth
"""Fill-in template for a finance refresh, applied in one batch.

    make finance-template          # writes data/finance/refresh-input.yaml
    (fill in the numbers that changed; blank = unchanged)
    make finance-refresh DRY=1     # preview every change
    make finance-refresh           # apply

The template is generated from the current savings.yaml / portfolio.yaml, so
its account and liability keys always match the real files, and each line
shows the last recorded value as a comment.

Every write goes through scripts/finance_edit.py, which stays the only writer
of the finance files. All operations run first against copies of the files.
The real files are replaced only after every operation has passed schema
validation, so a bad value leaves nothing half-applied. Today's row in
history.csv is recorded once, at the end.
"""
from __future__ import annotations

import argparse
import shutil
import sys
import tempfile
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import yaml  # noqa: E402

import finance_edit as fe  # noqa: E402
from lib.clock import today_kl  # noqa: E402
from lib.wealth.files import PORTFOLIO_PATH, SAVINGS_PATH  # noqa: E402

DEFAULT_INPUT = SAVINGS_PATH.parent / "refresh-input.yaml"
SECTIONS = {"date", "balances", "rates", "liabilities", "trades"}
LIABILITY_INPUT_FIELDS = {"outstanding", "statement_due", "payment_due_date"}
TRADE_FIELDS = {"market", "symbol", "side", "shares", "price", "code"}


class RefreshError(Exception):
    pass


# ── template ──────────────────────────────────────────────────────────────

def _fmt(value: object) -> str:
    if value is None:
        return "unknown"
    if isinstance(value, float) and value.is_integer():
        return f"{value:g}"
    return str(value)


def render_template(savings: dict, portfolio: dict, today: date) -> str:
    accounts = savings.get("accounts") or {}
    liabilities = savings.get("liabilities") or {}
    width = max([len(k) for k in [*accounts, *liabilities]] + [10]) + 3

    lines = [
        f"# Finance refresh input, generated {today.isoformat()} by `make finance-template`.",
        "# Fill in only what changed; a blank value means unchanged.",
        "# Preview: make finance-refresh DRY=1   Apply: make finance-refresh",
        f"date: {today.isoformat()}   # day the numbers were observed (debt as_of)",
        "",
        "# Balances, as shown in each app. MYR unless noted. Comment = last recorded.",
        "balances:",
    ]
    for key, acct in accounts.items():
        note = f"{_fmt(acct.get('balance'))} {acct.get('currency', 'MYR')} · {acct.get('type')}"
        if acct.get("lock_until"):
            note += f" · locked until {acct['lock_until']}"
        lines.append(f"  {key + ':':<{width}}  # {note}")

    lines += [
        "",
        "# Rates (% p.a.): only when the app shows a different rate from the comment.",
        "rates:",
    ]
    for key, acct in accounts.items():
        if acct.get("type") == "fd" or not acct.get("rate"):
            continue  # FD rates are contracted; zero-rate wallets have nothing to check
        lines.append(f"  {key + ':':<{width}}  # {_fmt(acct.get('rate'))}")

    lines += ["", "# Debt balances still owed (MYR). Use YYYY-MM-DD for dates.", "liabilities:"]
    for key, debt in liabilities.items():
        last = debt.get("outstanding")
        last_note = f"{_fmt(last)} as of {debt.get('as_of')}" if last is not None else "unknown"
        lines.append(f"  {key}:")
        lines.append(f"    {'outstanding:':<{width}}  # {last_note}")
        if debt.get("type") == "credit_card":
            lines.append(f"    {'statement_due:':<{width}}  # statement amount")
            lines.append(f"    {'payment_due_date:':<{width}}  # YYYY-MM-DD")

    held = [f"{h['symbol']} {_fmt(h.get('shares'))}" for h in portfolio.get("us_holdings") or []]
    held += [f"{h['symbol']} {_fmt(h.get('shares'))}" for h in portfolio.get("my_holdings") or []]
    lines += [
        "",
        f"# Trades since the last refresh. Holding now: {', '.join(held) or 'none'}.",
        "# US price in USD, MY price in MYR. A first MY buy also needs code (e.g. code: \"1155\").",
        "#   - {market: US, symbol: NVDA, side: buy, shares: 1, price: 140.00}",
        "#   - {market: MY, symbol: MAYBANK, side: sell, shares: 100, price: 10.30}",
        "trades: []",
        "",
    ]
    return "\n".join(lines)


def write_template(out: Path, today: date) -> None:
    savings = yaml.safe_load(SAVINGS_PATH.read_text(encoding="utf-8"))
    portfolio = yaml.safe_load(PORTFOLIO_PATH.read_text(encoding="utf-8"))
    out.write_text(render_template(savings, portfolio, today), encoding="utf-8")


# ── apply ─────────────────────────────────────────────────────────────────

def _blank(value: object) -> bool:
    return value is None or (isinstance(value, str) and not value.strip())


def _number(value: object, where: str) -> float:
    if isinstance(value, bool):
        raise RefreshError(f"{where}: {value!r} is not a number")
    try:
        return float(value)  # type: ignore[arg-type]
    except (TypeError, ValueError) as exc:
        raise RefreshError(f"{where}: {value!r} is not a number") from exc


def _holding(portfolio_path: Path, market: str, symbol: str) -> dict | None:
    doc = yaml.safe_load(portfolio_path.read_text(encoding="utf-8"))
    key = "us_holdings" if market == "US" else "my_holdings"
    return next((h for h in doc.get(key) or [] if h.get("symbol") == symbol), None)


def _apply_trade(trade: dict, portfolio_path: Path, i: int) -> str:
    where = f"trades[{i}]"
    if not isinstance(trade, dict):
        raise RefreshError(f"{where}: expected a mapping like {{market: US, symbol: ...}}")
    unknown = set(trade) - TRADE_FIELDS
    if unknown:
        raise RefreshError(f"{where}: unknown field(s) {', '.join(sorted(unknown))}")
    market = str(trade.get("market", "")).upper()
    if market not in ("US", "MY"):
        raise RefreshError(f"{where}: market must be US or MY")
    symbol = str(trade.get("symbol", "")).strip()
    side = str(trade.get("side", "")).lower()
    if not symbol or side not in ("buy", "sell"):
        raise RefreshError(f"{where}: needs symbol and side (buy/sell)")
    shares = _number(trade.get("shares"), f"{where}.shares")
    price = _number(trade.get("price"), f"{where}.price")
    if shares <= 0 or price <= 0:
        raise RefreshError(f"{where}: shares and price must be positive")

    cost_field = "avg_cost_usd" if market == "US" else "avg_cost"
    current = _holding(portfolio_path, market, symbol)

    if side == "buy":
        if current is None:
            sets = [f"shares={shares:g}", f"{cost_field}={price:.4f}"]
            if market == "MY":
                if _blank(trade.get("code")):
                    raise RefreshError(f"{where}: first buy of a MY stock needs code")
                sets.append(f"code={trade['code']}")
            fe.portfolio_add(market, symbol, sets, path=portfolio_path)
            return f"{symbol}: new position {shares:g} @ {price:.4f}"
        old_shares, old_avg = float(current["shares"]), float(current[cost_field])
        new_shares = old_shares + shares
        new_avg = round((old_shares * old_avg + shares * price) / new_shares, 4)
        fe.portfolio_set(
            market, symbol, [f"shares={new_shares:g}", f"{cost_field}={new_avg}"],
            path=portfolio_path,
        )
        return f"{symbol}: {old_shares:g} @ {old_avg} -> {new_shares:g} @ {new_avg}"

    if current is None:
        raise RefreshError(f"{where}: no {market} holding {symbol} to sell")
    old_shares = float(current["shares"])
    left = old_shares - shares
    if left < -1e-9:
        raise RefreshError(f"{where}: selling {shares:g} but only {old_shares:g} held")
    if abs(left) < 1e-9:
        fe.portfolio_delete(market, symbol, path=portfolio_path)
        return f"{symbol}: sold all {old_shares:g}, position removed"
    fe.portfolio_set(market, symbol, [f"shares={left:g}"], path=portfolio_path)
    return f"{symbol}: {old_shares:g} -> {left:g} shares (avg cost unchanged)"


def apply_refresh(data: dict, savings_path: Path, portfolio_path: Path) -> list[str]:
    """Apply one filled template to the given files. Returns a change log."""
    if not isinstance(data, dict):
        raise RefreshError("input is empty or not a mapping")
    unknown = set(data) - SECTIONS
    if unknown:
        raise RefreshError(f"unknown section(s): {', '.join(sorted(unknown))}")
    observed = data.get("date") or today_kl()
    if not isinstance(observed, date):
        raise RefreshError(f"date must be YYYY-MM-DD, got {observed!r}")

    savings = yaml.safe_load(savings_path.read_text(encoding="utf-8"))
    accounts = savings.get("accounts") or {}
    liabilities = savings.get("liabilities") or {}
    log: list[str] = []

    for key, value in (data.get("balances") or {}).items():
        if _blank(value):
            continue
        if key not in accounts:
            raise RefreshError(f"balances: no account {key!r}")
        new = _number(value, f"balances.{key}")
        old = accounts[key].get("balance")
        fe.savings_set(key, [f"balance={new}"], path=savings_path)
        log.append(f"balance  {key}: {_fmt(old)} -> {_fmt(new)}")

    for key, value in (data.get("rates") or {}).items():
        if _blank(value):
            continue
        if key not in accounts:
            raise RefreshError(f"rates: no account {key!r}")
        new = _number(value, f"rates.{key}")
        old = accounts[key].get("rate")
        fe.savings_set(
            key,
            [f"rate={new}", "rate_unverified=false",
             f"rate_reason=Owner read {new}% p.a. in app on {observed.isoformat()}."],
            path=savings_path,
        )
        log.append(f"rate     {key}: {_fmt(old)} -> {_fmt(new)}")

    for key, fields in (data.get("liabilities") or {}).items():
        if fields is None:
            continue
        if key not in liabilities:
            raise RefreshError(f"liabilities: no liability {key!r}")
        if not isinstance(fields, dict):
            raise RefreshError(f"liabilities.{key}: expected outstanding/statement_due/...")
        unknown = set(fields) - LIABILITY_INPUT_FIELDS
        if unknown:
            raise RefreshError(f"liabilities.{key}: unknown field(s) {', '.join(sorted(unknown))}")
        sets: list[str] = []
        if not _blank(fields.get("outstanding")):
            amount = _number(fields["outstanding"], f"liabilities.{key}.outstanding")
            sets += [f"outstanding={amount}", f"as_of={observed.isoformat()}"]
            log.append(f"debt     {key}: {_fmt(liabilities[key].get('outstanding'))} -> {_fmt(amount)}")
        if not _blank(fields.get("statement_due")):
            due = _number(fields["statement_due"], f"liabilities.{key}.statement_due")
            sets.append(f"statement_due={due}")
            log.append(f"debt     {key}: statement due {_fmt(due)}")
        if not _blank(fields.get("payment_due_date")):
            sets.append(f"payment_due_date={fields['payment_due_date']}")
            log.append(f"debt     {key}: pay by {fields['payment_due_date']}")
        if sets:
            fe.liability_set(key, sets, path=savings_path)

    for i, trade in enumerate(data.get("trades") or []):
        log.append("trade    " + _apply_trade(trade, portfolio_path, i))

    return log


def run_apply(input_path: Path, dry_run: bool) -> int:
    if not input_path.exists():
        print(f"[Status: Warning] {input_path} not found; run `make finance-template` first.")
        return 1
    data = yaml.safe_load(input_path.read_text(encoding="utf-8"))

    # Work on copies in the same directory, so the final replace stays on one filesystem.
    with tempfile.TemporaryDirectory(dir=SAVINGS_PATH.parent) as tmp:
        savings_copy = Path(tmp) / SAVINGS_PATH.name
        portfolio_copy = Path(tmp) / PORTFOLIO_PATH.name
        shutil.copy2(SAVINGS_PATH, savings_copy)
        shutil.copy2(PORTFOLIO_PATH, portfolio_copy)
        try:
            log = apply_refresh(data, savings_copy, portfolio_copy)
        except (RefreshError, fe.EditError) as exc:
            print(f"[Status: Critical] nothing written: {exc}")
            return 1
        except Exception as exc:  # pydantic ValidationError from finance_edit
            print(f"[Status: Critical] nothing written, schema rejected the result: {exc}")
            return 1

        if not log:
            print("[Status: OK] template has no values filled in; nothing to do.")
            return 0
        print("\n".join(log))
        if dry_run:
            print(f"[Status: OK] dry run: {len(log)} change(s) validated, nothing written.")
            return 0
        if savings_copy.read_bytes() != SAVINGS_PATH.read_bytes():
            savings_copy.replace(SAVINGS_PATH)
        if portfolio_copy.read_bytes() != PORTFOLIO_PATH.read_bytes():
            portfolio_copy.replace(PORTFOLIO_PATH)

    fe._record_history_if_real(None)
    print(f"[Status: OK] {len(log)} change(s) written; today's history snapshot recorded.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    p_tpl = sub.add_parser("template", help="write a fresh fill-in template")
    p_tpl.add_argument("--out", type=Path, default=DEFAULT_INPUT)
    p_apply = sub.add_parser("apply", help="apply a filled template")
    p_apply.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    p_apply.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    if args.command == "template":
        write_template(args.out, today_kl())
        print(f"[Status: OK] template written to {args.out}")
        return 0
    return run_apply(args.input, args.dry_run)


if __name__ == "__main__":
    sys.exit(main())
