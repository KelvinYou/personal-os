---
type: howto
status: active
summary: Pick TDD or BDD by who must agree on the behaviour; TDD for logic you own alone, BDD when several roles share one executable specification, and plain Given/When/Then wording when only clarity is needed.
updated: 2026-11-22
---

# When to use BDD or TDD

TDD and BDD are not competing tools. They answer different questions:

| | TDD (test-driven development) | BDD (behaviour-driven development) |
| --- | --- | --- |
| Question it answers | Is this code correct? | Are we building the right behaviour? |
| Main reader | The developer (and the AI agent) | Product, QA and developers together |
| Unit of work | A function, module or class | A user-visible scenario |
| Format | Ordinary test code (`pytest`, Vitest) | Gherkin `.feature` files with Given / When / Then, bound to step definitions |
| Typical tools | `pytest`, Vitest, Jest | Cucumber, behave, pytest-bdd, SpecFlow |
| Main cost | Writing tests before code | Maintaining the Gherkin layer plus step definitions |

## The deciding question

**Do people other than the developer need to read and agree on the
specification?**

- No: use TDD.
- Yes, and the business rules are many or regulated: use BDD.
- Yes, but only occasionally: write acceptance criteria in Given / When / Then
  prose and test them with TDD. This is the lightweight middle option.

## Use TDD when

1. You are the only one who has to agree on the behaviour, for example on a
   solo project, an internal tool, or a library.
2. The logic is algorithmic or data-heavy: parsers, scoring, thresholds,
   validation, calculations.
3. You need fast feedback: unit tests run in seconds, Gherkin suites usually
   do not.
4. You are refactoring and need a safety net at the function level.
5. An AI agent writes the code. A failing test written first is the clearest
   stop condition you can give it.

## Use BDD when

1. Product owners, QA or compliance must sign off on the behaviour, and a
   shared document reduces misunderstanding.
2. The domain has many business rules with edge cases, such as payments,
   refunds, permissions, KYC or pricing tiers.
3. Acceptance criteria are already written per ticket, and the team wants
   them to be executable instead of drifting from the code.
4. Requirements change often, and the scenarios act as living documentation
   of the current rules.
5. QA writes or reviews scenarios and does not read application code.

## Do not use BDD when

- Nobody outside engineering reads the `.feature` files. The Gherkin layer
  becomes a second copy of the tests that someone has to maintain.
- The behaviour is purely technical, such as caching, retries or data
  migrations. Given / When / Then adds words and no shared understanding.
- The team will not keep step definitions reusable. Scenarios that each need
  their own step code soon cost more than they return.

## Using both together

In larger teams the two usually stack instead of competing:

```text
BDD scenario (outer loop: the feature is accepted)
  └── TDD unit tests (inner loop: each piece is correct)
```

Write one failing scenario for the feature, then drive each piece of the
implementation with TDD until the scenario passes.

## Lightweight option: Given / When / Then without a framework

You get most of BDD's clarity without the tooling cost when you:

1. Write the acceptance criteria in plans and tickets as Given / When / Then,
   so each one is a checkable outcome.
2. Name or document the tests the same way, for example
   `test_given_sleep_debt_over_threshold_when_logging_then_warning`.
3. Keep the tests in the normal TDD suite.

## How this repository applies it

Personal-OS uses **TDD plus user-journey acceptance**, not formal BDD:

- Logic: test first, as the per-subtask loop in
  [dev-sop](../dev-sop.md) requires.
- UI: Playwright regression suites (`make test-browser`) and the `verify-web`
  feature maps, which describe each feature from the user's point of view.
- Acceptance criteria: use the lightweight Given / When / Then wording above
  when handing a task to an agent.

Formal BDD is not adopted here because there is a single owner and no
non-engineering reader of the specification. Reconsider it only if a second
role (product, QA or compliance) starts reviewing behaviour.

Related: [UI-first development](ui-first-development.md) replays the same
scenarios before and after API integration, which pairs naturally with
Given / When / Then acceptance criteria.
