# ADR-0003: Keep the simulation core deterministic and framework-independent

- Status: Accepted
- Date: 2026-07-25

## Context

The MVP must support explainable scoring, delayed effects, contribution
evidence, state snapshots, save and resume, and alternate-path replay. Generative
AI may be added later for narrative or coaching, but it must not silently alter
scores or make the same run irreproducible.

The application also needs a clear boundary between product content, simulation
rules, browser persistence, and React rendering so those layers can evolve
independently.

## Decision

- Implement scenario content as typed data in `src/scenario.ts`.
- Implement transitions, scoring, delayed effects, interaction rules, reports,
  and counterfactual replay as pure TypeScript functions in `src/engine.ts`.
- Store an immutable configuration snapshot inside each simulation state.
- Record every applied effect in a contribution ledger.
- Capture a state snapshot at the start and after every submitted decision.
- Keep React and browser persistence outside the simulation engine.
- Do not permit generative AI to directly mutate deterministic scores.

## Consequences

Benefits:

- The same inputs produce the same metric trajectory.
- Scoring and replay can be unit tested without rendering the UI.
- Reports can reference concrete decisions and contribution records.
- A database, server, or alternate UI can reuse the same simulation core.
- Future AI-generated narrative can fail without blocking progression.

Tradeoffs:

- Scenario effects and interactions must be authored explicitly.
- Scenario schema changes require typed migration work.
- Richer stochastic behavior must use an explicit seeded random source rather
  than ambient randomness.
