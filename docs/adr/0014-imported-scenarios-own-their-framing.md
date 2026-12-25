# ADR-0014: Imported and designed scenarios own their mandate, constraints, and starting capital

- Status: Accepted
- Date: 2026-07-25

## Context

A `ScenarioDesign` is always built on top of a `baseScenarioId` (a built-in
`PlayableScenario`). `materializeScenarioDesign` produces the playable scenario
by spreading the base scenario and overriding a fixed set of fields (id, title,
summary, scoring weights, threshold guidance, stages, rounds). Three
player-facing framing fields were never in that override set — `mandate`,
`constraints`, and `startingCapital` — so they silently inherited from the base
scenario.

The AI blueprint schema (ADR-0013) accepts `mandate`, `constraints`, and
`startingCapital`, and `parseScenarioBlueprint` validates them, but
`blueprintToScenarioRecords` never copied them onto the design. The result: an
imported scenario displayed the base playbook's briefing and budget rather than
its own. Concretely, a semiconductor blueprint imported on top of the
healthcare base pack rendered the healthcare mandate ("Increase care
capacity…"), the healthcare constraints, and a $32M envelope instead of the
imported $25M.

## Decision

Treat these three fields as scenario-owned content that flows from the design,
not the base scenario:

- Add optional `mandate`, `constraints`, and `startingCapital` to
  `ScenarioDesign`.
- `blueprintToScenarioRecords` populates them from the blueprint, falling back
  to the base scenario when the blueprint omits them.
- `materializeScenarioDesign` overrides them from the design, falling back to
  the base scenario when the design omits them.

The base scenario remains the fallback source, so nothing changes for designs
that do not specify these fields.

## Consequences

- Imported scenarios now display their own briefing mandate, constraints, and
  investment envelope. This is the intended fix.
- Fix-forward only: runs already materialized and saved to `localStorage`
  before this change keep the base scenario's framing until re-created. No
  storage migration is introduced (the stored `SimulationState` already holds
  its own copy of the scenario).
- `ScenarioDesign` gains three optional fields. They are optional, so the
  versioned storage envelope stays backward compatible: older stored designs
  parse unchanged and fall back to the base scenario.
- The Scenario Designer UI exposes these three fields (Executive mandate, Known
  constraints, Investment envelope), seeded from the base scenario when a design
  does not set them, so hand-built scenarios can override them too. Blank
  constraint lines are dropped on save. Designs that never touch these fields
  still inherit them from the base scenario exactly as before.
