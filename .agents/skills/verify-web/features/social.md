# Social accounts

## Sub-features

- `全部账号` is the default and is also available at `?account=all`. The `各账号待处理分布` overview shows status totals and compares accounts by workload and follower count. On narrow screens each account's nonzero queues and follower reading fit without horizontal scroll. A nonzero total jumps to its queue section. `粉丝净增` jumps to a chart comparing the same start and end dates across accounts. Missing readings are labeled.
- Account tabs show pending totals and select an account at `?account=<id>`.
- `趋势图` jumps to `社媒趋势`. `按日` starts with daily follower change per account, then publishing volume and average 24-hour views. Select a date or click a column to update the readings together. `按月` starts with a monthly report showing publication and measurement counts and each account's observed growth interval. Monthly history charts appear when multiple months have data. `粉丝总量走势` expands the original follower totals chart.
- `待处理`: posts waiting for review with every page (click = zoom), `通过` / `退回`; approved, sent-back, errata, upcoming stats reads, and open comments are grouped in the all-account queue.
- Each account shows its pending items before the follower trend and 24-hour ranking. The trend has a labeled follower scale. The ranking shows five posts by default and `查看完整排行` expands the rest. Any metric heading sorts all posts with a 24-hour reading, and clicking again reverses the order. Each row shows the cover and all eight metrics with comparison bars. Select a post title to jump to its metrics row in the full posts table.

## How to get to it (user POV)

Sidebar **Social accounts** → `/social`. Needs the sibling repo `../social-lab` with its `.venv`.

## Driving it with drive.mjs

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route "/social?account=gr" --heading "Social accounts" --click "全部账号" \
  --expect-text "各账号待处理分布" --read-only --label social-all

node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route /social --heading "Social accounts" --expect-text "各账号待处理分布" \
  --wait-for 'ul[aria-label="账号待办和粉丝"]' --click "粉丝净增" \
  --expect-text "各账号按相同日期比较" --width 390 --read-only --label social-mobile

node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route /social --heading "Social accounts" --click "趋势图" --click "按月" \
  --expect-text "月报" --expect-text "篇均 24 小时浏览" --click "粉丝总量走势" \
  --expect-text "每月取最后一次观测" --width 390 --read-only --label social-trends

node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route "/social?account=gr" --heading "Social accounts" --expect-text "发布后 24 小时排行" \
  --wait-for 'table[aria-label="24 小时帖子表现对比"]' --click "收藏率" --click "收藏率" \
  --click "查看完整排行" --expect-text "同类点击率" --click "收起排行" --read-only --label social-account
```

## Gotchas

- `通过` and `确认退回` write the owner's real review record, and an approval lets an agent publish. Never click them on real
  data: start the server with `SOCIAL_LAB_DIR=<copy>` (copy `scripts/`, `config/`, the CSVs and one post; link `.venv`).
- Page images are private: keep screenshots in `web/.verify-web/`.
