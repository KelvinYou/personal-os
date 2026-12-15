# Finance Research Desk records

Choose the research method and structure to fit the owner's question. Keep the
answer private under `data/finance/research/<id>.yaml`. A brief can cover any
question. Use dated sources and show assumptions and uncertainty in the findings.

```yaml
schema_version: 1
kind: research
id: compare-choices
title: Compare the available choices
question: What changes the decision?
prepared_on: 2026-12-14
findings: |
  State the answer and evidence in the structure that fits the question.
sources: []
```

Use a title that is safe to show in the desk’s masked view. Sources, when used, have `label`, `url` (HTTPS), and `verified_at`. Add
`review_by` when an expiry date is useful. Use `scripts/finance_research.py validate FILE`
to validate a record. Owner reviews attach to the saved revision.

For a buy-vs-rent proposal, the existing `kind: rent_vs_buy` format provides
computed scenarios and what-if controls. Use the Python calculator and put its
inputs fingerprint into the recommendation. See
[the existing model](../../../../docs/design/finance-research.md).
Public post handoff is restricted to owner-accepted proposals with verified
public inputs. Never include private personal figures in a public artifact or
execute a trade, transfer, or application as part of research.
