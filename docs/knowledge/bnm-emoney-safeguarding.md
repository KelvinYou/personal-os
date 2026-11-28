---
type: reference
status: draft
summary: How Bank Negara Malaysia's e-money policy requires non-bank issuers to safeguard customer float, and what that means for ledger and reconciliation design.
updated: 2026-11-10
review_after: 2027-05-10
---

# BNM E-Money Safeguarding

## Question

When a Malaysian non-bank e-money issuer (EMI) holds customer balances, what must be true of the money, and what does that force in the ledger?

## Verified claims

Source: BNM, [Policy Document on Electronic Money](https://www.bnm.gov.my/-/pd-emoney25), issued and effective 31 January 2025 ([PDF](https://www.bnm.gov.my/documents/20124/943361/27012025_Revised_E-Money_PD_v2.pdf)). It applies to EMIs approved under section 11 of the Financial Services Act 2013 or the Islamic Financial Services Act 2013. Limited-purpose EMIs are excluded by the 2024 exemption orders. Paragraph numbers below are from the PDF; `S` means a standard (must), `G` means guidance (should).

- **Separation (S 16.1).** Funds collected in exchange for e-money must sit in an account separate from working capital and any other business funds.
- **Trust account (S 16.2).** A non-bank EMI deposits those funds in a trust account with a bank, established under the Trustee Act 1949.
- **Permitted outflows (S 16.2(b)).** Only refunds to customers, payments to merchants for settlement (including repaying advance settlement by intermediaries such as a payment system operator or acquirer), and credit transfers to another e-money or bank account.
- **Permitted investments (S 16.2(c)).** High-quality liquid ringgit assets only: bank deposits, federal government or BNM debt securities, Cagamas debt securities, and other instruments BNM specifies.
- **Coverage invariant (S 16.3).** The trust account must at all times cover total outstanding e-money liabilities. G 16.4 encourages topping up within one working day if it falls short.
- **Small-issuer exception (G 16.5).** An EMI with outstanding liabilities under RM1 million may use a bank guarantee, or another method at par with it that BNM approves in writing beforehand.
- **Concentration (G 16.6).** Spreading placements across several banks is recommended.
- **Wallet limit (S 20.6 to 20.9).** The limit must fit the purpose and size of transactions. Raising it to RM5,000 or more, or changing product functionality, needs BNM's prior written approval. A smaller increase needs 14 days' notice.

## Interpretation

These are my reading, not BNM's words.

- S 16.3 is a ledger invariant, not a policy aspiration: `sum(customer e-money balances) <= trust account balance` must be checkable at any moment. That implies a customer-liability ledger and a bank-side trust ledger, reconciled continuously rather than at month end.
- S 16.2(b) limits what a trust-account debit may be. A payout-reason code on every trust-account movement makes that auditable.
- Idempotent posting matters more here than in a consumer app: a replayed event that double-credits a wallet creates a liability with no matching trust funds. The toy version of this is `scripts/ledger_demo.py`.

## Not covered here

Minimum capital, eKYC tiers, technology-risk controls, outsourcing and reporting duties are in the same 77-page PDF and were not read for this note. The wallet-limit section also references the separate AML/CFT and e-KYC policy documents. Stablecoin and crypto-asset activity are outside this policy document; check BNM's Payment Systems page for current coverage. The related [Payment System Operator policy](https://www.bnm.gov.my/-/pd-pso-2022) (22 December 2022) was only read at summary level.

## Open questions

- Which of these duties bind a licensed payment institution that is not an EMI?
- How does the Interoperable Fund Transfer Framework (30 June 2026) change settlement flows for EMIs?
