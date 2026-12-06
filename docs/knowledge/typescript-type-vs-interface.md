---
type: howto
status: active
summary: Default to a TypeScript type alias; use an interface only for declaration merging, a library-style public API or a class contract.
updated: 2026-12-06
---

# TypeScript: type or interface

**Default to `type`. Use `interface` when you need declaration merging or a
library-style API.** When unsure, use `type`; it is cheap to change later.

## Why `type` is the default

It covers primitives, unions and tuples, which `interface` cannot express:

```ts
type ID = string | number;
type Status = 'active' | 'inactive';
type UserOrAdmin = User | Admin;
```

## When `interface` earns its place

**Declaration merging**, such as augmenting a third-party type:

```ts
// Extend Express's Request globally
interface Request {
  user?: User;
}
```

**Class contracts**, where `implements` reads naturally:

```ts
interface Serializable {
  serialize(): string;
}
class Config implements Serializable { /* ... */ }
```

## Comparison

| | `type` | `interface` |
|---|---|---|
| Primitives and unions | Yes | No |
| Declaration merging | No | Yes |
| Extending | `&` intersection | `extends` |
| Used with `implements` | Works | Works |

```mermaid
flowchart TD
    Q1{"Union or primitive alias?"} -->|Yes| TYPE["Use type"]
    Q1 -->|No| Q2{"Declaration merging?"}
    Q2 -->|Yes| INT["Use interface"]
    Q2 -->|No| Q3{"Library API or class contract?"}
    Q3 -->|Yes| INT
    Q3 -->|No| TYPE
```

Reference: [TypeScript Handbook — Differences between type aliases and interfaces](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#differences-between-type-aliases-and-interfaces).
