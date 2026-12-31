# Overview

## Sub-features

- The section index jumps to Agent work, Finance, Health & daily life, Social accounts, Diagnostics and Spaces.
- Agent work shows counts and observed session titles. Open agent board goes to `/board`.
- Finance shows balances, asset history and allocation, finance attention, journal entries and expandable accounts and holdings. The page's Show amounts control starts masked and resets on reload.
- Health & daily life shows the latest measured values, sleep history, an expandable table of up to 14 observations and open decisions. Open health dashboard goes to `/health`.
- Social accounts shows queues, recent posts and available follower and comment records per account.
- Diagnostics shows monthly agent signals, skill outcomes and the registered workflow inventory. Spaces links to the 3D viewers.

## How to get to it (user POV)

Open `/` or select Overview in the dashboard navigation. Legacy root URLs with Office parameters redirect to `/office`.

## Driving it with drive.mjs

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route / --heading Overview --wait-for '[data-overview-chart="agents"]' \
  --wait-for '[data-overview-chart="assets"] svg' --wait-for '[data-overview-chart="sleep"] svg' \
  --expect-text 'Recorded accounts & holdings' --expect-text 'Open decisions' \
  --expect-text 'Hook-triggered' --full --label overview --read-only
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route / --heading Overview --wait-for '[data-overview-chart="agents"]' \
  --wait-for '[data-overview-chart="assets"] svg' --width 390 --full \
  --click 'Read daily observations' --label overview-mobile --read-only
```

## Gotchas

- The sections load independently. Wait for the actual chart or an explicit empty/error state.
- The asset and sleep charts each require at least two observations. Zero agent counts are valid and render unfilled bars.
- Leave amounts masked in captured journeys. The dashboard uses real local records, so keep evidence under `web/.verify-web/`.
