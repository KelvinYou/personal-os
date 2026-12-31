# Health & daily life

## Sub-features

- Switch between 14, 30 and 90 calendar days ending today in the configured local time zone.
- Compare sleep, recovery, training and daily life charts across the same calendar days. Each chart shows its latest reading, period mean and days logged.
- Use the pointer or arrow keys on any chart to preview the same date across all charts. Click, tap, press Enter or use **Inspect date** to keep that day selected.
- Read the selected day's sleep stages and recorded activity sessions. Expand the dated records under **Daily observations** for the full table, or scroll to **Open decisions**.

## How to get to it (user POV)

Open `/health`, select **Health & daily life** in the sidebar or mobile **Menu**, or select **Open health dashboard** in Overview.

## Driving it with drive.mjs

```bash
cd web
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route / --heading Overview --wait-for '#overview-daily a[href="/health"]' \
  --click 'Open health dashboard' --click '90 days' --expect-text 'Latest readings' \
  --expect-text 'Daily observations' --label health-overview --read-only --full
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route / --heading Overview --width 390 --click Menu --click 'Health & daily life' \
  --click '14 days' --expect-text 'Latest readings' --label health-menu --read-only
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route /health --heading 'Health & daily life' --wait-for '[data-health-trend="sleep_hours"] svg' \
  --width 320 --dark --expect-text 'Open decisions' --label health-narrow --read-only --full
```

## Gotchas

- A single reading appears as a dot. Missing calendar days leave gaps, and a metric without readings shows an empty state.
- Changing the range resets the inspected date and updates charts and records. Open decisions are independent of the range.
- Evidence contains real local records. Keep captures under `web/.verify-web/`.
