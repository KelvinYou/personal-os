---
name: wealth-manager
description: >
  Research financial decisions and investments,
  manage investment portfolio, and summarize tracked assets across all supported vehicles (stocks, MMFs, FDs, digital banks).
  Use this skill whenever the user asks about stocks, portfolio, investments, savings allocation,
  interest rates comparison, net worth, asset allocation, a financial/investment plan, tax-efficient
  investing (PRS, ETF withholding tax), or mentions buying/selling shares — even if they don't
  explicitly say "wealth" or "portfolio". Also trigger when the user provides a new trade,
  updates savings placement, asks "where should I put my money", or "is my plan any good".
  Also acts as the office Finance manager: trigger on "research", "compare buy vs rent", "should I buy a property",
  "give me finance advice", or a Research-desk revision request.
---

# Wealth Manager

Understand the question using the owner's relevant holdings, cash flow, goals, and
policy. Treat a recorded target as the owner's preference and verify whether it
still applies. Choose which scenarios, risks, and valuation or decision methods
fit the task. Research current material claims using reliable sources with dates.
Compare conflicting evidence and state the assumptions that could change the answer.

Use `make wealth JSON=1` for supported tracked valuations and the transaction
journal for recorded movements. Keep unpriced positions, stale observations, and
unknown liabilities visible. Use the stock-analysis submodule when its analyses
or calculations help the question. Independently verify information that may have
changed. The holdings file records positions, and public market sources own price
observations. Maintain this split and use `scripts/finance_edit.py` for authorized
holdings writes. Never execute a transaction or publish private holdings.

## Product Recommendation Check

Before recommending any ETF, fund, stock or account (including switching from one to another):

1. **Availability:** confirm the owner's broker (moomoo MY today) can actually trade it. If it cannot,
   say so and price the alternative broker (licensing, funding route, deposit/FX cost).
2. **Side-by-side comparison** against the realistic alternatives the owner can buy, from sources
   checked this session: expense ratio, dividend withholding for a Malaysian (US-domiciled 30%,
   Irish-domiciled fund 15% on US dividends), distribution vs accumulating, US estate-tax exposure.
3. **All-in cost at the owner's real ticket size:** commission, platform fee, SST, exchange/clearing
   fees, FX spread, and funding cost, per order and per year. Show the break-even.
4. If a figure cannot be verified, label it unverified; never let it drive the recommendation silently.

For a requested Research Desk proposal, follow the
[research record contract](references/research-proposals.md). A research brief can
answer any finance question. The rent-vs-buy calculator is available when that
model fits. Keep arithmetic reproducible and real records private.
