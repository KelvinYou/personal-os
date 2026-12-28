# Social accounts

## Sub-features

- One card per XHS account (followers, change, posts waiting); a click selects it (`?account=<id>`).
- `待处理`: posts waiting for review with every page (click = zoom), `通过` / `退回`; approved, sent-back and overdue items.
- `帖子`: state and numbers per post; `粉丝` trend; comments with no reply or like (only the account that is scanned).

## How to get to it (user POV)

Sidebar **Social accounts** → `/social`. Needs the sibling repo `../social-lab` with its `.venv`.

## Driving it with drive.mjs

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route /social --heading "Social accounts" --expect-text "待处理" --read-only --label social
```

## Gotchas

- `通过` and `确认退回` write the owner's real review record, and an approval lets an agent publish. Never click them on real
  data: start the server with `SOCIAL_LAB_DIR=<copy>` (copy `scripts/`, `config/`, the CSVs and one post; link `.venv`).
- Page images are private: keep screenshots in `web/.verify-web/`.
