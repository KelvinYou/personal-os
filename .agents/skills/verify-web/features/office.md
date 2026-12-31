# Office (town: Lab and Finance)

Design owners: [office town](../../../../docs/design/office-world.md) (departments, layout, deep links) and
[attention radar](../../../../docs/design/office-attention-radar.md) (the Lab).

## Sub-features

- Background music: `Play music` / `Pause music` (visible label BGM) and `Music volume`
  in the town toolbar, also in fullscreen. Local **Carefree** by Kevin MacLeod, 96 BPM,
  upbeat ukulele/guitar/marimba, about 3:25 with repeat playback. Visible music credit and CC BY 4.0 link.
  Silent on entry; remembers volume only. Department
  changes and fullscreen preserve playback; leaving Office stops it. Classic town is frozen.
  Drive: `--route '/office?mode=demo&scenario=team' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' --click 'Play music' --click 'Pause music' --label office-music --read-only`.
- Page = the world. Beside the sidebar the Office page is only the 3D town filling the column; there is
  no visible header, source bar, Lab key, page footer or below-scene content. The h1 ("Who needs you
  right now?" / "Finance") is visually hidden. Demo is URL-only (`?mode=demo`);
  Classic town (`?scene=town`) and `/office/collaboration` are URL-only; an `Alert me` choice saved
  earlier still applies. A source or roster error shows as an alert over the scene.
- HUD departments (`World departments`: `Lab · N need you`, `Finance · <notice>`) in the
  town toolbar, rendered after mount: one flat town, three buildings in one
  canvas (the west one is an empty pavilion with no department since 2026-12-18); switching never changes page. Projected building names always sit over the scene, with an
  owner-wait count badge (CSS `data-badge`; the button name stays the building name). Workstation buttons
  (`Assets`, `Notices`, `Workbench`, `Research`) appear only for the selected building; projected buttons and person labels push each
  other up instead of overlapping. Deep links: `?dept=finance&station=assets|notices|analysis`. Old
  `/office/world[?place=finance]` links redirect here.
- Radar scene: four zones (Needs you, Ready for review, Working stations, Done shelf), floating
  labels with client (`Claude` / `Codex` / `Demo`), zone time and skill badge; subagent labels show
  their agent type. `Name labels` toggle, camera reset/zoom/focus.
- Session details: Model, Tokens, Est. cost (`Not priced` without an `office.prices` entry),
  `With subagents` total, and a **Subagents** tree listing every delegate in the history window
  (fresh ones are buttons that open them). Demo seeds a finished `Explore` delegate on the parent of
  `web-fetch`. Drive:
  `--route '/office?mode=demo&scenario=team' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' --wait-for .radar-label --click 'web-fetch: Working for 4m' --click 'Open parent session' --expect-text 'Subagents' --expect-text 'With subagents' --label lab-subagent-tree --read-only`
- Side panel (`Show panel` / `Hide panel`, closed on entry; selecting a person, department or
  station opens it, and so does a deep link with `dept`, `station` or `#office-tasks`; Escape closes it): attention queue, details, Finance detail, timeline
  and `Office tasks` all live here.
- Attention queue (panel, "LOOK AT NEXT"): needs-you then review, oldest first; a row opens
  session details with `Back to queue`. Below it, `ELSEWHERE IN TOWN` lists other departments' owner
  decisions (`web/lib/office-attention.ts`): `Finance: N proposals to review`; a row opens that station. The same labels appear on the HUD
  department buttons. Demo seeds one Finance
  proposal. Drive:
  `--route '/office?mode=demo&scenario=team' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' --click 'Show panel' --click 'Finance: 1 proposal to review' --expect-text 'Research desk' --label town-waits --read-only`
  (expectations run after clicks, so assert `ELSEWHERE IN TOWN` in a separate drive without the click).
- Day timeline ("TODAY"): one lane per session, `Replay day`, `Back to live`, slider "Replay time".
- `Office tasks` (live only, collapsed): workbench + task composer.
- `Fullscreen` (town toolbar): native fullscreen of the world (covering the sidebar), or a labelled
  expanded view when the browser declines or lacks it (iPhone). Same HUD and panel (a bottom sheet at
  ≤ 760 px), plus `Exit fullscreen`. Escape: walking
  view → overview, then panel detail, then leave expanded; in native Chromium fullscreen a held Esc
  exits. Suite: `office-immersive`. Drive:
  `--route '/office?mode=demo&scenario=team' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' --click 'Fullscreen' --expect-text 'Exit fullscreen' --label fullscreen --read-only`
  (`drive.mjs` runs every `--wait-for` before clicking, so never wait for the fullscreen class).
- Classic town (frozen): `/office?scene=town` — the former garden town, walk/cameras, worker list
  (its posts board was removed 2026-12-18). Its suites: `office-player`, `office-camera`, `office-courtyard`, `office-team`,
  `office-workbench`.
- Posts (`/posts`) and the Content Lab department (`?dept=content`) were removed 2026-12-18; both moved to `~/Documents/dev/social-lab`.

## Content Lab journey

Removed 2026-12-18: the Content Lab (Ideas / Pipeline / Review / Results), its `content-lab` browser
suite and the posts reader moved to `~/Documents/dev/social-lab`. The west building is now an empty pavilion with no
department, button or panel; nothing to drive here.

## How to get to it (user POV)

Sidebar **Spaces → 3D Office**, or use **3D Office** on the Overview. Demo without private config: `/office?mode=demo&scenario=team`
(busy day across all zones). Classic town: `/office?scene=town`.

## Driving it with drive.mjs

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route "/office?mode=demo&scenario=team" --wait-for canvas --wait-for .radar-label \
  --heading "Who needs you right now?" --click "Show panel" --expect-text "LOOK AT NEXT" --label radar-demo
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route "/office?scene=town&mode=demo&scenario=team" --wait-for canvas --wait-for .office-host-label \
  --expect-text "Radar view" --label town-frozen
```

Proof: `after.png` shows people standing in zones with labels and the queue on the right;
`writes` is empty.

## Gotchas

- Wait for both `canvas` and `.radar-label` (radar) or `.office-host-label` (town); otherwise the
  screenshot is an empty room that still reports `pass`.
- Live mode reads the owner's Codex and Claude Code sessions; labels show generated person names
  and skill ids only, but prefer demo mode unless the change is about live observation.
- Done-shelf labels are hidden unless selected; on screens ≤ 760px only needs-you labels show.
- Movement/camera changes need `make test-browser SUITES="office-radar office-player office-camera"`
  before and after (AGENTS.md).

## Kenney Mini characters

`/office/characters` previews original locally bundled Kenney Mini Characters 2.0 (CC0).
Check the six-role lineup, select a character, switch Standing / Seated and Front / Side / Back.
The labels describe the role family, not bespoke garments. The official asset keeps its palette.

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route /office/characters --wait-for canvas --expect-text "Office characters" --label mini-cast
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route /office/characters --wait-for canvas --click Seated --click Side --width 390 --label mini-seated
```

The radar shares these figures and the Furniture Kit props. Its town has timber-and-plaster
pavilions, department-coloured terrace tiles, and stone paving on the avenue and plaza.
Wait for `.radar-canvas-shell[data-assets-ready="true"]` in addition to labels before capturing the world.
Home uses the same source geometry; its architectural style stays Walnut House.


## Finance department

The second building of the town. `Finance` tab, a projected desk button, a click on a desk or
`?dept=finance` opens it; the panel shows the amount-free notice and four workstation buttons, and
the detail below shows Asset overview, Finance notices, the Finance workbench (default) or the Research desk
(Finance manager proposals; `station=research`, the `Research` desk button or a click on the Finance manager). Amounts
remain masked until Show amounts. Finance notices renders `report.attention` (the `/finance`
"Needs attention" list, links into `/finance#<tab>`); the aside notice shows an open workbench
task first, otherwise the first attention item. Demo (`&mode=demo`) uses only the canonical synthetic wealth
fixture (proof text: `Matured 16 days ago`). Every width and deep link frames the whole town; the selected building gets a ground outline.

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route '/office?mode=demo&scenario=team&dept=finance' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' \
  --click 'Notices' --expect-text 'Finance notices' --label town-finance --read-only
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route '/office?dept=finance&station=assets' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' \
  --heading 'Finance' --expect-text 'Gross tracked assets' --label finance-assets --read-only
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route '/office?mode=demo&dept=finance' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' \
  --click 'Research' --expect-text 'Who is ahead at year 20' --expect-text 'Demo proposals cannot be reviewed' --label research-demo --read-only
```

Research desk: `kind: research` displays sourced briefs on arbitrary questions and shares the review controls. Private findings follow the finance privacy toggle. The buy-vs-rent calculator and its what-if controls are available for modeled proposals. Amounts stay masked and the what-if inputs are hidden until Show amounts. What-if sends
`POST /api/finance/research` `op: whatif` (never saved); Accept / Ask for revision / Decline append to
private `data/finance/research/reviews.jsonl` — never click them in a real-data capture.

Walking: `Overview` / `First person` / `Third person` (top-left of the town). kelvin.ai starts in the
plaza; the overview follows them; WASD / ↑ walk (one brisk speed, no run), ← → turn, F at a desk opens it (`F · Open …` button), Esc returns
to overview, R to the plaza; touch uses the joystick. The live pose is `data-player` on
`.radar-canvas-shell`. Department switching, desk buttons, deep links, legacy redirects, reload,
320/390, dark and the third-person walk to a desk are in `office-departments.spec.ts` (synthetic records only). Do not click Show amounts in real-data captures.
`--click 'Finance'` hits the top-nav **Finance** dashboard link first; use `?dept=finance`, then click a
desk button (`Notices`, `Assets`, `Workbench`, `Research`). Desk buttons do not exist while the Lab is selected.
At ≤ 640 px the desk buttons are hidden (too small over the whole town); drive Finance there
through `?dept=finance&station=…`, not `--click 'Notices'`.

## Durable finance workbench

Default entry: `/office?dept=finance` (Finance opens the workbench). The workbench loads independently
of the valuation report. Funding task creation can link a reported purchase;
only that purchase becomes confirmed. To edit movement evidence, first choose
**Show amounts** (synthetic journeys only), select a step and status, enter
original-currency amount and evidence, and **Save step evidence**. Reload retains
the selected record's revisions. A stale revision displays a conflict and retains
the unsaved draft until an explicit reload.

**Monthly allocation** and **Scenario comparison** require a worksheet title,
current assumptions/date and an explicit **I confirm these inputs are current**.
**Calculate & save result** runs Python calculations and saves inputs and results.
**Mark result reviewed** persists review status, never a transfer or trade.
Policy & missing inputs lists unconfigured keys; missing emergency settings block
allocation. Money and evidence stay hidden by default. Real-data capture must
never reveal amounts or submit a write.

Demo routes use synthetic seed data plus browser session history replayed by the
same Python command path in a temporary directory. **Reset demo** clears only
that browser session. Demo POSTs are expected in mutation journeys; they cannot
write private finance files. Test suite: `finance-workbench` (save/reload,
independent evidence, conflict draft retention, allocation, review, scenarios,
320/390 dark). The conflict UI response is injected; actual concurrent-revision
rejection is covered by Python storage tests.

```bash
cd web && node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route '/office?dept=finance' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' \
  --expect-text 'Saved tasks' --label finance-workbench --read-only
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route '/office?dept=finance' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' \
  --click 'Monthly allocation' --expect-text 'Available after usual bills' \
  --width 390 --dark --label finance-monthly-masked --read-only
node ../.agents/skills/verify-web/scripts/drive.mjs --port 3041 \
  --route '/office?dept=finance' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' \
  --click 'Scenario comparison' --expect-text 'Starting cash' \
  --width 320 --label finance-scenarios-masked --read-only
```
