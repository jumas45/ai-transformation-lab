# ADR-0004: Use seeded question pools for replay-safe variation

- Status: Accepted
- Date: 2026-07-25

## Context

The original MVP used one fixed question for each of five decision stages.
Repeated plays therefore presented the same evidence and choices. The product
needs more replay value without weakening assessment consistency, saved-session
fidelity, deterministic scoring, or counterfactual analysis.

Ambient randomness inside the simulation engine would make a run difficult to
audit and could change questions after save, resume, or replay.

## Decision

- Author each decision stage as a pool containing a canonical question and one
  or more comparable variants.
- Generate a fresh run seed at the application boundary when a user launches a
  new simulation.
- Select exactly one question from each stage with a stable seeded hash.
- Store the seed and selected question IDs in `SimulationState`.
- Resolve all gameplay, reporting, and counterfactual behavior from the stored
  question IDs.
- Preserve the selected mix when saving, resuming, reviewing, or replaying a
  run.
- Keep the simulation effects deterministic after question selection.

## Consequences

Benefits:

- New runs can present different questions while the same seed reproduces the
  same five-question mix.
- Saved sessions always return to the exact question that was active.
- Completed-run evidence and counterfactual replay remain auditable.
- The initial ten-question pool supports 32 possible five-round mixes.
- Future question variants can be added without changing the engine contract.

Tradeoffs:

- Authored variants must remain comparable in difficulty and scoring impact.
- Scenario versioning is required when question IDs or effects change.
- The MVP does not yet expose seed entry or sharing in the user interface.
