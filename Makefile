# Personal-OS Makefile
# 一键自动化入口：降低每日/每周执行摩擦

PYTHON := .venv/bin/python3
DAILY_DIR := data/daily
SCRIPTS_DIR := scripts
TODAY = $(shell $(PYTHON) $(SCRIPTS_DIR)/local_today.py)
IDEAS_ROOT ?= data/ideas
IDEA_INPUT ?= templates/startup-idea-input.yaml
IDEA_MODE ?= single
IDEA_ENGINE ?= demo
IDEA_MODEL ?= sonnet
IDEA_CONFIG ?= config/idea_pipeline.yaml

.PHONY: office office-check office-push-test finance-push agent-wait delivery ui-rework coros-health archive sync-protocol setup setup-ideas setup-private doctor doctor-web clean-web test test-browser today daily check weekly sync-coros report lint deck-lint travel-lint travel-build travel-check travel-build-all travel-check-all check-mermaid kb-check kb-index kb-eval kb-graph skills-cheatsheet kb-notes kb-notes-eval migrate decisions-due decision-new calibration wealth web flows eval evals evals-list eval-rollup agent-cost agent-costs idea-validate idea-init idea-evaluate idea-confirm-test idea-record-result idea-add-evidence nutrition-validate projects git-hours day-off help

## 建立 .venv 并安装依赖 (public repo 即可跑)
setup:
	@python3 -m venv .venv
	@.venv/bin/pip install --quiet --upgrade pip
	@.venv/bin/pip install --quiet -r requirements.txt
	@echo "[Status: OK] .venv 就位。下一步: make doctor"

## Install the optional Claude Agent SDK for real model execution
setup-ideas:
	@.venv/bin/pip install --quiet -r requirements-ideas.txt
	@echo "[Status: OK] optional idea-pipeline model dependency installed."

## Attach your own private data repository; never alters existing data/.
## Usage: make setup-private DATA_REPO=git@github.com:you/my-data.git
setup-private:
	@if [ -z "$(DATA_REPO)" ]; then echo "Usage: make setup-private DATA_REPO=<your-private-repo-url>"; exit 1; fi
	@python3 $(SCRIPTS_DIR)/setup_private.py --repo "$(DATA_REPO)"

## 环境自检 (区分 error / expected / warning)
doctor:
	@python3 $(SCRIPTS_DIR)/doctor.py

## 同上，但把 web 依赖缺失视为 error (给 make web 用)
doctor-web:
	@python3 $(SCRIPTS_DIR)/doctor.py --web

## Remove isolated Next.js build caches (web/.next-*: Playwright, verify and one-off builds) and Playwright output; keeps web/.next
clean-web:
	@find web -maxdepth 1 -name '.next-*' -type d -exec rm -rf {} +
	@rm -rf web/test-results
	@echo "[Status: OK] isolated web build caches removed; web/.next kept"

## 校验营养数据集结构 (datasets/nutrition)
nutrition-validate:
	@$(PYTHON) $(SCRIPTS_DIR)/nutrition_validate.py

## 给 repo 装上「工作时间不 commit / push」检查: make git-hours REPOS="../social-lab ../social-lab/data"
git-hours:
	@$(PYTHON) $(SCRIPTS_DIR)/git_hours.py install $(REPOS)

## 登记请假或公共假期，当天放行 commit / push: make day-off [DATE=2026-12-25]
day-off:
	@$(PYTHON) $(SCRIPTS_DIR)/git_hours.py off $(DATE)

## 校验项目注册表并列出各项目 git 状态 (config/projects.yaml); STATUS= / KIND= 过滤
projects:
	@$(PYTHON) $(SCRIPTS_DIR)/projects.py $(if $(STATUS),--status $(STATUS)) $(if $(KIND),--kind $(KIND))

.PHONY: toolkit-sync
## Copy reusable files (diagram style, doc-writing, design-doc) to ../agent-toolkit, commit and push them, and list what needs porting by hand; CHECK=1 writes nothing (config/toolkit_sync.yaml)
toolkit-sync:
	@$(PYTHON) $(SCRIPTS_DIR)/toolkit_sync.py $(if $(CHECK),--check,)

## 跑 Python 测试 + mermaid 渲染检查 + web typecheck
test:
	@$(PYTHON) -m unittest discover -s tests -t . -v
	@python3 $(SCRIPTS_DIR)/check_mermaid.py
	@$(PYTHON) $(SCRIPTS_DIR)/kb_check.py
	@$(PYTHON) $(SCRIPTS_DIR)/kb_eval.py
	@if [ -f ../social-lab/scripts/research_sync.py ]; then \
		../social-lab/.venv/bin/python3 ../social-lab/scripts/research_sync.py check; \
	else \
		echo "[Status: Warning] research ↔ datasets/nutrition NOT compared — ../social-lab missing"; \
	fi
	@if [ -d web/node_modules ]; then \
		cd web && npm run --silent typecheck && npm run --silent test && echo "[Status: OK] web typecheck and interface contracts passed"; \
	else \
		echo "[Status: Warning] 跳过 web typecheck — web/node_modules 缺失 (cd web && npm i)"; \
	fi

.PHONY: test-fast
## 快速内循环：只跑 Python 单测。用法: make test-fast [T="wealth office"]（无 make: .venv/bin/python3 scripts/test_fast.py wealth）
test-fast:
	@$(PYTHON) $(SCRIPTS_DIR)/test_fast.py $(T)

.PHONY: diagram diagram-check diagram-lint
## Render a flat explainer diagram (PNG/HTML, plus GIF/MP4 when it has steps): make diagram SPEC=path/to/x.spec.json [OUT=dir] [STILL=1]; rules in docs/diagram-visual-guide.md
diagram:
	@test -n "$(SPEC)" || (echo "usage: make diagram SPEC=x.spec.json [OUT=dir] [STILL=1]" && exit 2)
	@node scripts/diagram/render.mjs "$(SPEC)" $(if $(OUT),"$(OUT)",) $(if $(STILL),--still,)

## Render every diagram-kit example as a still (needs Chrome); fails if a render breaks
diagram-check:
	@for f in scripts/diagram/examples/*.spec.json scripts/diagram/components/*.spec.json; do node scripts/diagram/render.mjs "$$f" output/diagram-check --still >/dev/null || exit 1; done; echo "[Status: OK] diagram kit renders all examples"

## Lint diagrams for meaning and geometry (icon reuse, duplicate badges, lines through panels/nodes, colliding arrowheads, ambiguous labels, missing alt): make diagram-lint [SPEC=x.spec.json]; default = every kit example
diagram-lint:
	@fail=0; for f in $(if $(SPEC),$(SPEC),scripts/diagram/examples/*.spec.json scripts/diagram/components/*.spec.json); do node scripts/diagram/render.mjs "$$f" output/diagram-lint --lint >/dev/null || fail=1; done; \
	if [ $$fail = 0 ]; then echo "[Status: OK] diagram lint clean"; else echo "[Status: Critical] diagram lint found errors (see above)"; exit 1; fi

.PHONY: diagram-interactive page-check toolkit-import toolkit-check
## Build a clickable diagram for an HTML page: make diagram-interactive SPEC=x.json OUT=x.html [FRAGMENT=1]; rules in docs/diagram-interactive.md
diagram-interactive:
	@test -n "$(SPEC)" -a -n "$(OUT)" || (echo "usage: make diagram-interactive SPEC=x.json OUT=x.html [FRAGMENT=1]" && exit 2)
	@node scripts/diagram/interactive/build.mjs "$(SPEC)" "$(OUT)" $(if $(FRAGMENT),--fragment,)

## Check any HTML page for text overflow and overlap: make page-check PAGE=x.html [LANGS=zh,en] [SHOTS=dir]
page-check:
	@test -n "$(PAGE)" || (echo "usage: make page-check PAGE=x.html [LANGS=zh,en] [SHOTS=dir]" && exit 2)
	@node scripts/diagram/interactive/check-page.mjs $(PAGE) $(if $(LANGS),--langs=$(LANGS),) $(if $(SHOTS),--shots=$(SHOTS),)

## Copy shared skill files from the latest ../agent-toolkit (edit them there, never here)
toolkit-import:
	@$(PYTHON) $(SCRIPTS_DIR)/sync_toolkit.py

toolkit-check:
	@$(PYTHON) $(SCRIPTS_DIR)/sync_toolkit.py --check

# Social media targets (post-chart, gr-stats, gr-reply, posts-check, content-run) moved to ~/Documents/dev/social-lab (2026-12-18).

## 真实浏览器回归 (@playwright/test + 系统 Chrome, 自动起隔离的 Next dev server); 不在 make test 里
## 用法: make test-browser [SUITES="office-player home-interactions"]  可选 TEST_PORT / CHROME_PATH
test-browser:
	@cd web && npm run --silent test:browser -- $(SUITES)

# Reusable local 3D construction loop; preview state survives Playwright output cleanup.
SCENE ?= office
WIDTH ?= 1440
SCENE_PORT ?= 3051

.PHONY: scene-assets scene-preview scene-stop scene-reset scene-plan scene-check
scene-assets:
	@python3 scripts/scene_assets.py list --query "$(QUERY)"

scene-preview:
	@python3 scripts/scene_workflow.py preview --scene "$(SCENE)" --width "$(WIDTH)" --port "$(SCENE_PORT)" $(if $(filter 1,$(DARK)),--dark,)

scene-stop:
	@python3 scripts/scene_workflow.py stop --port "$(SCENE_PORT)"

scene-reset:
	@python3 scripts/scene_workflow.py reset

scene-plan:
	@python3 scripts/scene_workflow.py plan

scene-check:
	@python3 scripts/scene_workflow.py check

.PHONY: sculta-build sculta-smoke
## Headless Sculta build + glTF validation: make sculta-build SCRIPT=scripts/sculta/x.sculta OUT=output/sculta/x.glb [RENDER=output/sculta/x.png] [SCENE_SCULTA=/path/to/sculta]
sculta-build:
	@test -n "$(SCRIPT)" -a -n "$(OUT)" || (echo "usage: make sculta-build SCRIPT=scene.sculta OUT=out.glb [RENDER=out.png]" && exit 2)
	@python3 scripts/sculta_build.py --script "$(SCRIPT)" --out "$(OUT)" $(if $(RENDER),--render "$(RENDER)",)

## Prove Sculta + GLB export + validation work on this machine
sculta-smoke:
	@python3 scripts/sculta_build.py --script scripts/sculta/smoke.sculta --out output/sculta/smoke.glb

## Create today's observation row in the daily CSV
today:
	@$(PYTHON) $(SCRIPTS_DIR)/daily_observation.py

## Create an observation row for the specified date
daily:
	@$(PYTHON) $(SCRIPTS_DIR)/daily_observation.py "$(DATE)"

## 校验所有日志的 frontmatter schema
lint:
	@$(PYTHON) $(SCRIPTS_DIR)/lint_daily.py

## 校验 data/travel/*.md 的内部一致性 (时间轴 / 计数 / 悬空引用 / 红眼航班日期)
## 只查不用外部来源就能判定的缺陷; 需要查证官网的那一层不归它管
travel-lint:
	@$(PYTHON) $(SCRIPTS_DIR)/travel_lint.py $(TRAVEL_DOC)

## Check a .pptx against presentation-guide visual acceptance (cover artwork, dominant element, layout rhythm)
deck-lint:
	@test -n "$(DECK)" || (echo 'Usage: make deck-lint DECK=path/to/deck.pptx [EXEMPT=4,12] [LAYOUTS=1]'; exit 1)
	@$(PYTHON) $(SCRIPTS_DIR)/deck_lint.py "$(DECK)" --exempt "$(EXEMPT)" $(if $(LAYOUTS),--layouts)

## Render/check one normalized Markdown travel source; no AI or network calls
travel-build:
	@test -n "$(TRAVEL_DOC)" || (echo 'Usage: make travel-build TRAVEL_DOC=path/to/plan.md'; exit 1)
	@$(PYTHON) $(SCRIPTS_DIR)/travel_build.py "$(TRAVEL_DOC)"

travel-check:
	@test -n "$(TRAVEL_DOC)" || (echo 'Usage: make travel-check TRAVEL_DOC=path/to/plan.md'; exit 1)
	@$(PYTHON) $(SCRIPTS_DIR)/travel_build.py "$(TRAVEL_DOC)" --check

## Regenerate/check every travel source, reporting failure if any source fails
travel-build-all:
	@travel_result=0; for travel_doc in data/travel/*.md; do $(PYTHON) $(SCRIPTS_DIR)/travel_build.py "$$travel_doc" || travel_result=1; done; exit $$travel_result

travel-check-all:
	@travel_result=0; for travel_doc in data/travel/*.md; do $(PYTHON) $(SCRIPTS_DIR)/travel_build.py "$$travel_doc" --check || travel_result=1; done; exit $$travel_result

## 检查所有 Markdown 里的 mermaid 图能否在 GitHub 上正确渲染
## 不依赖 node —— 查的是「语法合法但渲染错」的那几类 bug (literal \n / 未声明 classDef)
check-mermaid:
	@python3 $(SCRIPTS_DIR)/check_mermaid.py

## Regenerate docs/skills-cheatsheet.md (owner-facing skill/doc index) from config/skills-cheatsheet.yaml
skills-cheatsheet:
	@$(PYTHON) $(SCRIPTS_DIR)/skills_cheatsheet.py

## Validate knowledge-note frontmatter, links, freshness, and the public/private boundary
kb-check:
	@$(PYTHON) $(SCRIPTS_DIR)/kb_check.py

## Generate the compact knowledge catalog (docs/knowledge/_catalog.md is ignored)
kb-index:
	@$(PYTHON) $(SCRIPTS_DIR)/kb_index.py --write-catalog

## Run the knowledge retrieval golden queries
kb-eval:
	@$(PYTHON) $(SCRIPTS_DIR)/kb_eval.py

## Search private personal notes (data/notes/, archive excluded): make kb-notes Q="question"; no Q prints the catalog
kb-notes:
	@test -d data/notes || { echo "[Status: Warning] data/notes/ not checked out"; exit 0; }
	@$(PYTHON) $(SCRIPTS_DIR)/kb_index.py --directory data/notes --recursive $(if $(Q),--query "$(Q)")

## Run the private golden queries in data/notes/_queries.yaml against data/notes/ (no-op without the private repo)
kb-notes-eval:
	@test -f data/notes/_queries.yaml || { echo "[Status: Warning] data/notes/_queries.yaml not checked out"; exit 0; }
	@$(PYTHON) $(SCRIPTS_DIR)/kb_eval.py --directory data/notes --recursive --queries data/notes/_queries.yaml

## Generate and portability-check the disposable Mermaid knowledge graph
kb-graph:
	@$(PYTHON) $(SCRIPTS_DIR)/kb_graph.py
	@python3 $(SCRIPTS_DIR)/check_mermaid.py docs/knowledge/_graph.md

## Validate an idea input without model calls
## Usage: make idea-validate IDEA_INPUT=path/to/input.yaml
idea-validate:
	@$(PYTHON) $(SCRIPTS_DIR)/idea_pipeline.py validate --input $(IDEA_INPUT) $(if $(EVALUATED_AT),--evaluated-at $(EVALUATED_AT),)

## Create the private idea record (requires the owner's data repository)
## Usage: make idea-init IDEA_INPUT=path/to/input.yaml
idea-init:
	@$(PYTHON) $(SCRIPTS_DIR)/idea_pipeline.py init --input $(IDEA_INPUT) --output-dir $(IDEAS_ROOT)

## Run the single-agent baseline or six-lens pipeline
## Usage: make idea-evaluate IDEA_INPUT=path/to/input.yaml IDEA_MODE=multi IDEA_ENGINE=demo
idea-evaluate:
	@$(PYTHON) $(SCRIPTS_DIR)/idea_pipeline.py evaluate --input $(IDEA_INPUT) --mode $(IDEA_MODE) --engine $(IDEA_ENGINE) --model $(IDEA_MODEL) --config $(IDEA_CONFIG) --output-dir $(IDEAS_ROOT) $(if $(RESPONSE),--response $(RESPONSE),) $(if $(EVALUATED_AT),--evaluated-at $(EVALUATED_AT),)

## Append a user confirmation for one executable ledger row
## Usage: make idea-confirm-test IDEA_ID=... IDEA_RUN_ID=... IDEA_TEST_ID=... CONFIRMED_BY=...
idea-confirm-test:
	@if [ -z "$(IDEA_ID)$(IDEA_RUN_ID)$(IDEA_TEST_ID)$(CONFIRMED_BY)" ]; then echo "Usage: make idea-confirm-test IDEA_ID=... IDEA_RUN_ID=... IDEA_TEST_ID=... CONFIRMED_BY=..."; exit 1; fi
	@$(PYTHON) $(SCRIPTS_DIR)/idea_pipeline.py confirm-test --idea-id $(IDEA_ID) --run-id $(IDEA_RUN_ID) --test-id $(IDEA_TEST_ID) --confirmed-by "$(CONFIRMED_BY)" --output-dir $(IDEAS_ROOT) $(if $(CONFIRMED_AT),--confirmed-at $(CONFIRMED_AT),)

## Append a user-owned validation result
## Usage: make idea-record-result IDEA_ID=... IDEA_RUN_ID=... IDEA_TEST_ID=... RESULT_STATE=INCONCLUSIVE RECORDED_BY=... OBSERVATION='...'
idea-record-result:
	@if [ -z "$(IDEA_ID)$(IDEA_RUN_ID)$(IDEA_TEST_ID)$(RESULT_STATE)$(RECORDED_BY)$(OBSERVATION)" ]; then echo "Usage: make idea-record-result IDEA_ID=... IDEA_RUN_ID=... IDEA_TEST_ID=... RESULT_STATE=... RECORDED_BY=... OBSERVATION=..."; exit 1; fi
	@$(PYTHON) $(SCRIPTS_DIR)/idea_pipeline.py record-result --idea-id $(IDEA_ID) --run-id $(IDEA_RUN_ID) --test-id $(IDEA_TEST_ID) --state $(RESULT_STATE) --recorded-by "$(RECORDED_BY)" --observation "$(OBSERVATION)" --output-dir $(IDEAS_ROOT) $(if $(RECORDED_AT),--recorded-at $(RECORDED_AT),) $(if $(ACTUAL_COST),--actual-cost $(ACTUAL_COST),) $(if $(ACTUAL_CURRENCY),--actual-currency $(ACTUAL_CURRENCY),) $(if $(ACTUAL_USER_MINUTES),--actual-user-minutes $(ACTUAL_USER_MINUTES),)

## Append one or more validated evidence items from a YAML list
## Usage: make idea-add-evidence IDEA_ID=... IDEA_INPUT=path/to/evidence.yaml
idea-add-evidence:
	@if [ -z "$(IDEA_ID)" ]; then echo "Usage: make idea-add-evidence IDEA_ID=... IDEA_INPUT=path/to/evidence.yaml"; exit 1; fi
	@$(PYTHON) $(SCRIPTS_DIR)/idea_pipeline.py add-evidence --idea-id $(IDEA_ID) --input $(IDEA_INPUT) --output-dir $(IDEAS_ROOT)

## Start the read-only Personal-OS MCP server (stdio)
mcp:
	@$(PYTHON) $(SCRIPTS_DIR)/personal_os_mcp.py

## 运行逻辑引擎检查 (Logic Engine)
check:
	@$(PYTHON) $(SCRIPTS_DIR)/report_gen.py

## 聚合周度数据，生成 Weekly Review Agent prompt
## 用法: make weekly 或 make weekly DATE=2026-03-22 (回溯指定周)
weekly:
	@$(PYTHON) $(SCRIPTS_DIR)/weekly_synthesis.py $(if $(DATE),--date $(DATE),) $(if $(COROS_INPUT),--coros-input $(COROS_INPUT),)

## Retired compatibility command; use the official COROS MCP through OAuth
sync-coros:
	@$(PYTHON) $(SCRIPTS_DIR)/sync_coros.py

## Evaluate normalized official MCP evidence from stdin without writing daily logs
coros-health:
	@$(PYTHON) $(SCRIPTS_DIR)/coros_health.py --input $(if $(COROS_INPUT),$(COROS_INPUT),-)

## 把某周 delta 的 calendar.yaml sidecar 推到 Google Calendar (一次性事件)
## 用法: make sync-calendar WEEK=2026-w31
sync-calendar:
	@$(PYTHON) $(SCRIPTS_DIR)/sync_calendar.py --week $(WEEK)

## 把 standard_week.yaml 的 Calendar anchors projection 推成周期性事件 (建一次就一直重复)
## 无提醒 + 标记 Free；推到独立日历 Personal-OS，可在侧边栏单独开关
## 用法: make sync-protocol DRY=1 (预览) 或 make sync-protocol (真推)
sync-protocol:
	@$(PYTHON) $(SCRIPTS_DIR)/sync_calendar.py --protocol $(if $(DRY),--dry-run,)

## 归档冷日志 + 清理 COROS 暂存 (dry-run 默认；APPLY=1 真写)
## 90 天外的 daily 折叠成周行，30 天外已 patch 的 fitness 直接删
## 用法: make archive 或 make archive APPLY=1 HOT=120
archive:
	@$(PYTHON) $(SCRIPTS_DIR)/archive.py $(if $(APPLY),--apply,) \
		$(if $(HOT),--hot-days $(HOT),) $(if $(FITNESS),--fitness-days $(FITNESS),)

## 运行 schema 迁移 (dry-run 默认；APPLY=1 真写)
migrate:
	@$(PYTHON) $(SCRIPTS_DIR)/lib/migrate.py $(if $(APPLY),--apply,)

## 列出今日到期需 review 的决策
decisions-due:
	@$(PYTHON) $(SCRIPTS_DIR)/decisions_due.py

## 创建一条新决策
## 用法: make decision-new SLUG=cancel-gym
decision-new:
	@if [ -z "$(SLUG)" ]; then echo "用法: make decision-new SLUG=<slug>"; exit 1; fi
	@$(PYTHON) $(SCRIPTS_DIR)/decision_new.py --slug $(SLUG) $(if $(REVIEW_DATE),--review-date $(REVIEW_DATE),)

## Tracked Assets 监控: 现金/到期/利率 + 股票估值 (NAV 计价产品仍不含)
## 用法: make wealth 或 make wealth DATE=2026-09-01 (预演到期)
wealth:
	@if [ ! -x $(PYTHON) ] || [ ! -f data/finance/savings.yaml ]; then \
		echo "[Status: Critical] wealth 前置条件不满足，跑 make doctor 看具体是哪一项："; \
		$(MAKE) --no-print-directory doctor; exit 1; \
	fi
	@$(PYTHON) $(SCRIPTS_DIR)/wealth_check.py $(if $(DATE),--date $(DATE),) $(if $(JSON),--json,)

## Write a fill-in template for a finance refresh to data/finance/refresh-input.yaml
finance-template:
	@$(PYTHON) $(SCRIPTS_DIR)/finance_refresh.py template

## Apply the filled refresh template through finance_edit.py; DRY=1 previews
finance-refresh:
	@$(PYTHON) $(SCRIPTS_DIR)/finance_refresh.py apply $(if $(DRY),--dry-run,)

## 启动本地理财仪表盘 (localhost only，不部署)
web:
	@$(MAKE) --no-print-directory doctor-web || exit 1
	@cd web && npm run dev

## 重新生成 /flows 仪表盘的数据 (Makefile targets + 脚本读写 + submodule 关系)
## 结构部分全自动派生；make doctor 会在它过期时报 warning
flows:
	@$(PYTHON) $(SCRIPTS_DIR)/flow_graph.py

## List every workflow in config/workflows.toml and its drift; 用法: make workflows [AREA=life|dev] [TRIGGER=manual|hook|schedule]
workflows:
	@python3 $(SCRIPTS_DIR)/workflows.py $(if $(AREA),--area $(AREA),) $(if $(TRIGGER),--trigger $(TRIGGER),)

## Launch the local virtual office; demo works without private configuration.
office:
	@cd web && npm run dev -- --hostname 127.0.0.1 --port 3000

## Check the private office configuration and current workspace evidence.
office-check:
	@$(PYTHON) $(SCRIPTS_DIR)/office_monitor.py

## Send one phone push test (office.push in private thresholds) and print the ntfy subscribe URL
office-push-test:
	@$(PYTHON) $(SCRIPTS_DIR)/office_signal.py --test-push

## Push once per new Warning/Critical Finance attention item (also runs at Claude Code SessionStart); DRY=1 previews
finance-push:
	@$(PYTHON) $(SCRIPTS_DIR)/finance_push.py $(if $(DRY),--dry-run,)

## Agent wait on human for a week (Codex + Claude Code records); 用法: make agent-wait [DATE=YYYY-MM-DD]
agent-wait:
	@$(PYTHON) $(SCRIPTS_DIR)/agent_wait.py $(if $(DATE),--date $(DATE),)

## AI delivery ledger for a week: commits, AI share, reverts, fix share, commit size, tokens vs 4-week baseline; 用法: make delivery [DATE=YYYY-MM-DD] [WEEKS=4]
delivery:
	@$(PYTHON) $(SCRIPTS_DIR)/delivery_ledger.py $(if $(DATE),--date $(DATE),) $(if $(WEEKS),--weeks $(WEEKS),)

## Mean UI rework rounds per route (figma vs code) from commit trailers; 用法: make ui-rework [SINCE="30 days ago"]
ui-rework:
	@$(PYTHON) $(SCRIPTS_DIR)/ui_rework_report.py $(if $(SINCE),--since "$(SINCE)",)

## 决策校准分析 (Brier score + 分布)
calibration:
	@$(PYTHON) $(SCRIPTS_DIR)/calibration.py

## 把最近一次 Claude Code session 转成 eval 记录 (审计 agent，不是审计我)
## 用法: make eval 或 make eval SESSION=recent-3 / SESSION=<session-id 前缀>
## 刻意用系统 python3: eval 最该能跑的时刻正是 .venv 坏掉的时候
eval:
	@python3 $(SCRIPTS_DIR)/session_eval.py $(if $(SESSION),--session $(SESSION),) $(if $(FORCE),--force,)

## 批量回填最近 N 次 session (默认 10)
## 用法: make evals 或 make evals N=30
evals:
	@python3 $(SCRIPTS_DIR)/session_eval.py --last $(if $(N),$(N),10) $(if $(FORCE),--force,)

## 列出磁盘上可用的 transcript (给 SESSION= 挑编号)
evals-list:
	@python3 $(SCRIPTS_DIR)/session_eval.py --list

## 月度 signal 汇总 —— 人工审计读这份，不读单条 eval
## 用法: make eval-rollup 或 make eval-rollup MONTH=2026-07
eval-rollup:
	@python3 $(SCRIPTS_DIR)/session_eval.py --rollup $(if $(MONTH),$(MONTH),$(shell $(PYTHON) $(SCRIPTS_DIR)/local_today.py --month))

## 一个 lab 工作单元 (social-lab 的一篇帖、game-script-lab 的一个游戏) 花了多少 token / 手点了几下手机
## 用法: make agent-cost REPO=social-lab UNIT=gr-xxx-2026-12-20 [POLICY=scripts-v1] [NOTE="..."]
agent-cost:
	@python3 $(SCRIPTS_DIR)/agent_cost.py record $(REPO) $(UNIT) $(if $(POLICY),--policy $(POLICY),) $(if $(TASK),--task $(TASK),) $(if $(NOTE),--note "$(NOTE)",)

## 所有 lab 的成本表 (REPO= 只看一个)
## 先自动补上写了新 test case 的 session (只限有 case_pattern 的 repo)，再印表
agent-costs:
	@python3 $(SCRIPTS_DIR)/agent_cost.py sync
	@python3 $(SCRIPTS_DIR)/agent_cost.py table $(REPO)

.PHONY: skill-evals
## Summarize independently reviewed synthetic skill regression evidence
skill-evals:
	@python3 $(SCRIPTS_DIR)/skill_regressions.py $(if $(JSON),--json,)

## Prepare weekly observations for synthesis
report: weekly

## 显示帮助
help:
	@echo "Personal-OS Commands:"
	@echo "  make setup              — 建立 .venv 并安装 requirements.txt"
	@echo "  make setup-ideas        — install optional Claude SDK for idea evaluation"
	@echo "  make setup-private DATA_REPO=... — attach your own private data repository"
	@echo "  make doctor             — 环境自检 (error / expected / warning)"
	@echo "  make doctor-web         — web 前置条件检查"
	@echo "  make test               — Python 测试 + web typecheck"
	@echo "  make today              — Create today’s observation row"
	@echo "  make daily DATE=...     — Create a dated observation row"
	@echo "  make lint               — 校验所有日志的 frontmatter schema"
	@echo "  make check-mermaid      — 检查 Mermaid 图"
	@echo "  make diagram SPEC=...   — render a flat explainer diagram (rules: docs/diagram-visual-guide.md)"
	@echo "  make diagram-check      — render all diagram-kit examples as a smoke test"
	@echo "  make diagram-lint       — lint diagram meaning and geometry (SPEC=... for one)"
	@echo "  make kb-check           — 检查知识笔记契约"
	@echo "  make skills-cheatsheet  — 重新生成 skill 速查表 (docs/skills-cheatsheet.md)"
	@echo "  make kb-index           — 生成知识目录"
	@echo "  make kb-eval            — 运行知识检索评估"
	@echo "  make kb-graph           — 生成知识图视图"
	@echo "  make kb-notes Q=\"...\" — 检索私有个人笔记 data/notes/"
	@echo "  make kb-notes-eval      — 私有笔记检索评估"
	@echo "  make travel-build-all / travel-check-all — Generate/check all travel pages"
	@echo "  make travel-build/check TRAVEL_DOC=path — Generate/check the main itinerary HTML"
	@echo "  make travel-lint        — 校验行程文档内部一致性 (TRAVEL_DOC=path 可指定单个文件)"
	@echo "  make deck-lint DECK=... — check a .pptx: cover artwork, dominant element, layout rhythm (EXEMPT=4,12 LAYOUTS=1)"
	@echo "  make check              — 运行逻辑引擎告警检查"
	@echo "  make idea-validate      — validate startup-idea input (IDEA_INPUT=...)"
	@echo "  make idea-init          — create private idea record (IDEA_INPUT=...)"
	@echo "  make idea-evaluate      — run idea pipeline (IDEA_MODE=single|multi, IDEA_ENGINE=demo|claude|scripted)"
	@echo "  make idea-confirm-test  — append user test confirmation"
	@echo "  make idea-record-result — append user test result"
	@echo "  make idea-add-evidence  — append evidence YAML"
	@echo "  make weekly             — 聚合本周数据 (可选: DATE=2026-03-22)"
	@echo "  make coros-health       — evaluate official MCP evidence (stdin or COROS_INPUT=...)"
	@echo "  make sync-calendar WEEK=... — 显式推送指定周 calendar.yaml 到 Google Calendar"
	@echo "  make sync-protocol      — 推常驻周锚点到 Calendar (DRY=1 预览)"
	@echo "  make archive            — 归档冷日志 + 清理 COROS 暂存 (APPLY=1 真写)"
	@echo "  make migrate            — dry-run schema 迁移 (APPLY=1 真写)"
	@echo "  make report             — 一键完整流程 (lint + check + weekly)"
	@echo "  make decisions-due      — 列出到期待 review 的决策"
	@echo "  make decision-new SLUG= — 创建新决策条目"
	@echo "  make calibration        — 决策校准分析 (Brier score)"
	@echo "  make wealth             — Tracked Assets: 现金/到期/股票估值 (可选: DATE=... / JSON=1)"
	@echo "  make web                — 启动本地理财仪表盘 (localhost)"
	@echo "  make office             — launch the local 3D office (open /office)"
	@echo "  make office-check       — check local Codex session observation"
	@echo "  make office-push-test   — send a phone push test and print the ntfy subscribe URL"
	@echo "  make finance-push       — push new Finance attention items to the phone (DRY=1 previews)"
	@echo "  make scene-assets QUERY=desk — search verified local 3D models and dimensions"
	@echo "  make scene-preview [SCENE=office|characters|home] [WIDTH=390] [DARK=1] — warm 3D capture"
	@echo "  make sculta-build SCRIPT=... OUT=... / sculta-smoke — headless Sculta build + glTF validation"
	@echo "  make scene-plan / scene-check — changed-file scope / final required checks"
	@echo "  make scene-stop / scene-reset — stop owned preview / start a fresh baseline"
	@echo "  make flows              — 重新生成 /flows 数据流仪表盘的数据"
	@echo "  make delivery           — AI delivery ledger: commits, AI share, reverts, fix share, commit size, tokens (可选: DATE=... WEEKS=4)"
	@echo "  make eval               — 最近一次 session 转 eval (可选: SESSION=recent-3)"
	@echo "  make evals              — 批量回填最近 N 次 session (可选: N=30)"
	@echo "  make evals-list         — 列出可用 transcript"
	@echo "  make eval-rollup        — 月度 agent signal 汇总 (可选: MONTH=2026-07)"
	@echo "  make skill-evals        — synthetic skill regression review counts (JSON=1 for dashboard report)"
	@echo "  make ui-rework          — mean UI rework rounds per route from commit trailers (可选: SINCE=\"30 days ago\")"
	@echo "  make help               — 显示本帮助"
