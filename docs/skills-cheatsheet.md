# Skill 速查表：我想做 X → 用什么

> 由 `config/skills-cheatsheet.yaml` 生成，改那里后运行 `make skills-cheatsheet`；`make test` 会检查是否同步。
> 给人看的索引。Agent 的路由以各 skill 的 `description` 为准：某个 skill 该触发没触发，改它的 description。

## 每日 / 每周 / 决策

| 我想… | 用 | 参考 |
|---|---|---|
| 记录今天的状态、睡眠、精力、观察 | `/daily-report` |  |
| 今天/这周做什么、排日程、改计划 | `/coach-planner` |  |
| 周复盘、看趋势、出周报 | `/weekly-review` |  |
| 记下一个重要决定，或回顾以前的决定 | `/decision-log` |  |

## 求职 / 学习

| 我想… | 用 | 参考 |
|---|---|---|
| 改简历、LinkedIn、作品集，ATS / 岗位匹配 | `/profile-optimizer` |  |
| 学什么、技术趋势、招聘需求、薪资、职业方向 | `/learning-agent` |  |

## 理财

| 我想… | 用 | 参考 |
|---|---|---|
| 股票、组合、存款放哪、净值、买房 vs 租房、录入交易 | `/wealth-manager` | [`finance-research.md`](design/finance-research.md) |
| 跑 / 复核 ai-stock-analysis 的回测、信号、策略对比 | `/quant-backtest-review` |  |

## 内容 / 社媒

| 我想… | 用 | 参考 |
|---|---|---|
| 想选题、把选中的点子放进 Content Lab | `/content-ideas` |  |
| 做一篇帖子：文案、图、视频、多平台 | `/social-post` | [`social-post-visual-guide.md`](social-post-visual-guide.md) |
| 只要标题、封面文字、视频开头 | `/dbs-title-cover-intro` |  |
| 草稿写好了，审一下 / 打分 | `/post-grader` |  |
| 改稿、润色、校对，保留原意和语气 | `/copy-editing` |  |
| 刷 XHS 找内容 → 做搬运轮播 + Reel 并发布 | `/xhs-curate-post` |  |
| 剪视频、HDR 转 SDR、导出检查 | — | [`video-editing-workflow.md`](knowledge/video-editing-workflow.md)<br>[`hdr-to-sdr-video.md`](knowledge/hdr-to-sdr-video.md) |

## 旅行

| 我想… | 用 | 参考 |
|---|---|---|
| 规划 / 修改行程、住哪、配套页面 | `/travel-plan` | [`travel-md-html-build.md`](design/travel-md-html-build.md) |

## 写代码 / 设计 web

| 我想… | 用 | 参考 |
|---|---|---|
| 需求或想法 → 实施计划 / 技术设计 / ADR | `/design-doc` | [`dev-sop.md`](dev-sop.md) |
| 改 web/ 的任何页面或 UI 组件 | `/astryx-project` |  |
| 新 UI 的视觉方向、字体、不要模板感 | `/frontend-design` |  |
| 说 web/ 改好之前先跑一遍并留证据；页面坏了 / 卡住 | `/verify-web` |  |
| 给 3D office / 世界加房间、家具、角色 | `/world-builder` | [`3d-scene-standard.md`](design/3d-scene-standard.md)<br>[`3d-world-workflow.md`](design/3d-world-workflow.md) |
| Mermaid / 流程图 / 架构图新增、修复、渲染不一致 | `/diagram-flow` | [`diagram-visual-guide.md`](diagram-visual-guide.md)<br>[`diagram-components.md`](diagram-components.md) |
| 难查的 bug、性能退化 | `/diagnose` ¹ |  |
| 测试先行写功能 / 修 bug | `/tdd` ¹ |  |
| 让 AI 追问、压力测试一个方案 | `/grill-me` ¹ |  |

## 仓库 / 提交 / 审查

| 我想… | 用 | 参考 |
|---|---|---|
| 改了 schema、字段、跨层边界，想确认改全了 | `/contract-guardian` |  |
| 同步远端、更新子模块、跨仓库收尾、能不能提交 | `/repo-orchestrator` |  |
| 提交（拆分、写 message、先子仓库后父仓库） | `/git-commit` |  |
| 审查当前 diff 的 bug（/code-review） | `/code-review` ¹ |  |
| 清理、简化刚改的代码（/simplify） | `/simplify` ¹ |  |

## 交付物（文档 / 图 / PPT）

| 我想… | 用 | 参考 |
|---|---|---|
| 做给别人看的页面、报告、artifact | — | [`artifact-design-guide.md`](artifact-design-guide.md) |
| 做 PPT | — | [`presentation-guide.md`](presentation-guide.md) |

## 维护 AI 本身

| 我想… | 用 | 参考 |
|---|---|---|
| 新建 / 修改 skill、跑 eval、调触发描述 | `/skill-creator` | [`README.md`](../reports/skill-regressions/README.md) |
| 找有没有现成 skill 可以装 | `/find-skills` ¹ |  |
| 让 AI 以后换个做法（行为纠正） | — | [`pending.md`](../reports/corrections/pending.md)<br>[`agent-protocol.md`](agent-protocol.md) |

¹ 用户级 / 插件 skill，不在本仓库 `.agents/skills/`。
