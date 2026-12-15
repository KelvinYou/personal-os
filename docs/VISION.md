# Personal-OS — 产品方向与架构愿景

## Purpose

Personal-OS combines the owner's private observations and preferences with
relevant research to make decisions about work, health, and personal projects.

## Design

- Preserve original observations, sources, and dates.
- Use deterministic tools for calculations and validation.
- Let the agent select evidence, research methods, and recommendations for the question.
- Report uncertainty and missing evidence explicitly.

## Information flow

```mermaid
flowchart TD
    Observations[Private observations]
    Context[Preferences and prior decisions]
    Research[Current research]
    Calculations[Metrics and calculations]
    Review[AI synthesis and planning]
    Output[Answer or requested artifact]
    Observations --> Calculations
    Observations --> Review
    Calculations --> Review
    Context --> Review
    Research --> Review
    Review --> Output
```

## Responsibilities

| Agent | Inputs | Output |
| --- | --- | --- |
| Weekly review | Observations, history, external evidence | Interpretation and any warranted next steps |
| Coach planner | Current situation, commitments, preferences, research | Advice or the requested plan |

## 未来演进方向

见 [ROADMAP.md](ROADMAP.md) —— 待办清单只在那里维护。

> 这里原本有一份 Near/Mid/Long-term checklist，已迁走。它同时是这类重复的活标本：
> 其中「SQLite 替换 flat YAML」和「pytest 覆盖」两条，与
> [DECISIONS.md §1](DECISIONS.md#1-明确不做避免旧话重提) 第 6、19 条**直接矛盾** ——
> 一份被遗忘的愿望清单会在下一次会话里把已经拒过的方案重新提上桌。
