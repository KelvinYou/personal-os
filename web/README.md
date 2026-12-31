# Personal OS Dashboard

**Local only. 不部署。** 本应用读取用户独立的 private `data/` 仓库里的 Tracked Assets 数据（不是完整净资产）；
`repos/ai-stock-analysis` 是 public repo，两者的隔离是有意为之
（见 `../ARCHITECTURE.md` §4）。任何形式的部署都要先解决
private 数据的托管边界。

## 跑起来

```bash
make web          # 仓库根目录，等价于 cd web && npm run dev
```

首次需要 `cd web && npm install`。首页链接到 Agent board、财务、社媒和 3D 空间。

`npm run dev` and `npm start` bind to `127.0.0.1` only, including when invoked
through `make web` or `make office`. Open `http://127.0.0.1:3000` on this computer;
other devices on the LAN cannot connect directly. Restart an already-running
server after changing these commands. Do not override `--hostname` with `0.0.0.0`.

## 它不算数

页面**不重新实现任何估值逻辑**。所有数字来自
`scripts/wealth_check.py --json`，也就是 `make wealth` 用的同一份代码。

在 TypeScript 里重写这些数学，会把 Phase B 刚从数据文件里消灭掉的
dual-owner 漂移原样搬到代码层。所以 `lib/report.ts` 只做一件事：
起子进程、解析 JSON、渲染。

改口径 → 改 `scripts/lib/wealth/`，CLI 和网页会一起变。

## 组件来源

`components/shared/` 下的原子组件是从
`repos/ai-stock-analysis/web/components/shared/` **复制**过来的，不是跨 repo import。
两个仓库可见性不同，不建立编译期耦合——否则公开 repo 的改动能 break 这个私有应用。

## Balance-sheet scope

Finance renders report v4: gross tracked assets, known outstanding MYR debt, recorded monthly commitments and assets after known debt. Missing loan balances stay unknown; the adjusted figure is not full net worth. Credit-card `outstanding` requires `as_of`; optional `statement_due` and `payment_due_date` describe a separate payment obligation. Monthly installments are not deducted from assets.

Optional private `data/finance/travel-cash.yaml` wallets are shown in CNY without conversion and excluded from MYR totals. History and allocation retain their gross-asset basis. The nav toggle switches light/dark mode; the setting is local to the browser.

## Social accounts

`/social` lists the XHS accounts of the sibling repo `../social-lab` (`SOCIAL_LAB_DIR` overrides the path). States and
numbers come from its `scripts/accounts_report.py`; this app does not recompute them. Pass / send back writes one row to
social-lab's review record, only for the exact pages on screen. The page never publishes, replies or likes.

## Build and check every dashboard page

Run `npm run build:dashboard` from `web/`. The script compiles all Next.js routes into
`.next-dashboard`, starts a separate browser-check instance, and checks the overview,
navigation, workspace pages, diagnostics and 3D routes. It needs Chrome and the local
data and model described in the feature map. The read-only checks save screenshots and
step outcomes under `.verify-web/dashboard-*/`. Set `VERIFY_PORT` to use a different
verification port.

## Interface design

The dashboard uses a local CSS theme derived from the owner's career visual pages.
The light palette pairs a blue-grey canvas with navy text and a single blue action
colour. Dark mode uses the same roles. Data and warning colours have semantic names.

- `app/theme.css` owns colour, typography and radii. Tailwind utilities use the same
  values through `tailwind.config.ts`.
- `app/controls.css` styles native controls. `components/ui/` supplies shared React
  components for actions, forms, disclosure, tables and media dialogs.
- `components/shared/dashboard-page.tsx` sets the page rhythm. Use it for standard
  pages. Office and Home have full-height viewports in the same app shell.
- `app/providers.tsx` stores the appearance choice. The standalone Home viewer
  reads the same palette. The build script checks routes and read-only interactions.
