# ADR-0043: Budgets that can run out

- Status: Accepted
- Date: 2026-12-25

## Context

In 13 of 15 scenarios the most expensive possible run cost less than the budget,
often about a third of it. Money was on screen and never mattered. Lowering the
budget alone would have repriced the generated options, because their prices were
worked out from it.

## Decision

Prices and budgets are now separate. `priceBase` sets prices, which have not
moved; `src/test/budget.test.ts` pins them. Generated scenarios get 3.4% of the
price base per stage, and Silicon Horizon goes from $45M to $18M. Shares from
3.3% to 3.6% all passed the balance tests, so 3.4% is not a knife edge.

An option a player cannot afford stays on screen, closed, with the reason. When
nothing fits, the least expensive option stays open and takes what is left, so no
run can get stuck. `openOptions` in the engine is the only place this is decided.

"Compare one decision" says when a changed choice would have made a later stage
unaffordable, instead of failing.

## Consequences

Buying the most expensive answer every time now runs short in most generated
runs. Choosing by the evidence rarely does. Runs saved earlier keep the budget
they started with. A custom scenario that never set its own budget uses its base
scenario's lower one.

Agents in Production and The Billable Hour keep their budgets. They can run out,
but on fresh draws even the biggest spender rarely does.
