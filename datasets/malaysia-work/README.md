# Malaysia work facts

Public rules and numbers that work and HR posts reuse: EPF, payroll deductions, tax, the Employment Act, public holidays.
This folder owns them. social-lab reads them with `scripts/lib/facts.py`; a post keeps only the pages it published.

- One YAML list per topic. Fields and allowed values: [schema.yaml](schema.yaml), checked by `tests/test_malaysia_work.py`.
- A new year or a changed rule is a **new record** with its own `from`; close the old one with `to`. Never overwrite a past value.
- `confidence` decides what may be quoted:
  - `official`: read in the official document, or in an unedited copy of it (`notes` says which).
  - `secondary`: news, law firm or payroll site. Say so on the page, or find the official text first.
  - `announced`: said by the government, not yet in force or not confirmed in law. Never write it as current.
- `recheck` is the day the value has to be looked up again before the next use.
- Not legal, tax or financial advice. The Employment Act covers Peninsular Malaysia and Labuan; Sabah and Sarawak have their own ordinances.

## Open

- EPF Basic Savings by age for 2027: not found on 2026-12-26. Only the age 60 figure was reported. kwsp.gov.my refuses automated reads.
- EPF 11% and the EIS amounts: official schedules not read, secondary sources agree.
- Personal relief RM12,000 for 2027: in LHDN's PCB 2027 specification; royal assent of the Finance Bill not found on 2026-12-25.
- Employment Act: the PDF was uploaded in 2023-11. A search on 2026-12-28 found no 2026 change to the sections used, which does not rule one out.
