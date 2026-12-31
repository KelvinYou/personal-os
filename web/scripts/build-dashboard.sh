#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."
verify="$PWD/.agents/skills/verify-web/scripts"
port="${VERIFY_PORT:-3041}"
evidence="$PWD/web/.verify-web/dashboard-$(date -u +%Y%m%dT%H%M%SZ)-$$"
export VERIFY_STATE_ROOT="$evidence"
cd web
NEXT_DIST_DIR=.next-dashboard npm run build
cd ..

trap 'if [ -f "$VERIFY_STATE_ROOT/.run-$port/pid" ]; then "$verify/cleanup.sh" "$port"; fi' EXIT
"$verify/launch.sh" "$port"
"$verify/doctor.sh" "$port"
cd web

status=0
drive() {
  node "$verify/drive.mjs" --port "$port" --out-root "$evidence" --read-only --asset-strict "$@" || status=1
}

drive --route / --heading Overview --label overview
drive --route / --heading Overview --width 320 --label overview-mobile
drive --route / --heading Overview --click "Dark appearance" --reduced-motion --label overview-dark
drive --route / --width 390 --click Menu --click Finance --expect-text "Holdings and records" --label mobile-navigation
drive --route / --width 390 --click Menu --click Diagnostics --click Flows --heading Overview --expect-text "Workflow map" --label mobile-diagnostics
drive --route '/board?mode=demo' --heading "Agent board" --expect-text "Needs you" --width 390 --label agent-board
drive --route /finance#cash --heading "Financial overview" --expect-text "Holdings and records" --width 390 --label finance
drive --route /social --heading "Social accounts" --click "趋势图" --click "按月" --expect-text "篇均 24 小时浏览" --width 390 --label social
drive --route /flows --width 390 --click Menu --click "Game Script" --expect-text "Game Script Lab 的本地实验与评测记录。" --label game-script
drive --route /eval-rollup --heading "Agent Signals" --expect-text "纠错复发" --width 320 --label agent-signals
drive --route /skill-regressions --heading "Skill regressions" --expect-text "Configuration comparison" --width 320 --label skill-evals
drive --route /flows --heading Flows --expect-text "Workflow map" --width 320 --label flows
drive --route /home-design --heading "Home design" --wait-for 'iframe >> [data-ready="true"]' --width 390 --label home
drive --route /home-design/viewer --wait-for '[data-ready="true"]' --label home-viewer
drive --route '/?mode=demo&scenario=team' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' --click "Show panel" --expect-text "LOOK AT NEXT" --width 390 --label office
drive --route '/office?scene=town&mode=demo&scenario=team' --wait-for .office-host-label --expect-text "Radar view" --label classic-office
drive --route '/office/world?place=finance&mode=demo' --wait-for '.radar-canvas-shell[data-assets-ready="true"]' --expect-text "Saved tasks" --label office-redirect
drive --route /office/team --heading "Task team" --width 390 --label task-team
drive --route /office/collaboration --heading "Office collaboration" --width 390 --label collaboration
drive --route /office/characters --heading "Office characters" --wait-for canvas --click Seated --click Side --width 390 --label characters

printf 'Dashboard evidence: %s\n' "$evidence"
exit "$status"
