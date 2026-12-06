---
type: howto
status: active
summary: Pick React state by scope and update frequency — useState, then useReducer, props, Context for slow-changing global values, Zustand for frequently changing shared state — and keep server state in TanStack Query or Apollo.
updated: 2026-12-06
---

# React state management

The answer is almost always "use less state", not "add a library". Start
local and lift state only when something else needs it.

## Decision flow

```mermaid
flowchart TD
    Q1{"Local to one component?"} -->|Yes| US["useState"]
    Q1 -->|No| Q2{"Complex update logic or many sub-states?"}
    Q2 -->|Yes| UR["useReducer"]
    Q2 -->|No| Q3{"Shared across many components?"}
    Q3 -->|No| PROP["Props: drilling is fine for one or two levels"]
    Q3 -->|Yes| Q4{"Updates often or performance critical?"}
    Q4 -->|No| CTX["Context"]
    Q4 -->|Yes| ZUS["Zustand"]
    Q4 -->|"Large app, many developers"| REDUX["Redux Toolkit"]
```

| Tool | When to use it |
|---|---|
| `useState` | A single value, a toggle, a form field |
| `useReducer` | Several related fields, state-machine-like logic |
| Context | Theme, locale, signed-in user: slow-changing and widely read |
| Zustand | Shared state that changes often: cart, filters, UI state |
| Redux Toolkit | Large team, complex domain, needs devtools and time travel |

## The Context re-render trap

Every consumer re-renders when a context value changes, even if it reads only
a small part of it.

```tsx
// Bad: one context for everything
const AppContext = createContext({ user, cart, theme, filters });

// Better: split by update frequency
const AuthContext = createContext(user);   // rarely changes
const CartContext = createContext(cart);   // changes often: use Zustand instead
const ThemeContext = createContext(theme); // rarely changes
```

Rule: Context is for state that changes rarely and is read widely. If it
changes on user interaction, use Zustand.

## Zustand for shared client state

```ts
import { create } from 'zustand';

interface CartStore {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (id: string) => void;
}

const useCartStore = create<CartStore>((set) => ({
  items: [],
  add: (item) => set((s) => ({ items: [...s.items, item] })),
  remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}));
```

Components re-render only when the slice they subscribe to changes; no
provider and no prop drilling.

## Server state is a different problem

Data from an API belongs in a data-fetching library, not in any of the above:
[TanStack Query](https://tanstack.com/query) for REST, Apollo Client for
GraphQL. They handle caching, background refetch and loading and error states.
Rebuilding that with `useEffect` plus `useState` is a mistake worth not
repeating.

Reference: [React — Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure),
[Zustand](https://github.com/pmndrs/zustand).
