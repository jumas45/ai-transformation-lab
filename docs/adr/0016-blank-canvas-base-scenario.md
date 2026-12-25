# ADR-0016: Scenarios built from scratch are parented to a neutral blank canvas

- Status: Accepted
- Date: 2026-07-26

## Context

Every `ScenarioDesign` carries a `baseScenarioId`, and
`materializeScenarioDesign` builds the playable scenario by spreading that base
scenario before overriding a fixed set of fields. ADR-0014 moved `mandate`,
`constraints`, and `startingCapital` into the design with the base scenario as
the fallback, and the designer UI seeds those fields from the base when a design
leaves them unset.

That fallback is right for a scenario cloned from a built-in playbook. It was
wrong for the "New Blank Scenario" action, because a blank design was still
parented to whichever industry scenario happened to be selected. The result was
a "blank" scenario that was not blank:

- The Executive mandate and Known constraints fields opened pre-filled with the
  parent's authored text (`scenarioDraft.mandate ?? baseScenario.mandate`), so
  Silicon Horizon's mandate and its five constraints read as if the author had
  typed them.
- `createBlankScenarioDesign` copied the parent's `scoringWeights` and derived
  `thresholdGuidance` from the parent's starting metrics.
- `industry` and `startingMetrics` were inherited by the spread in
  `materializeScenarioDesign` and could not be edited at all.
- The stage question pickers offered the parent's built-in questions, and
  "Create Question" cloned the parent's first built-in question *without*
  blanking it, stamping authored Silicon Horizon text into a new question.

Removing the fallbacks one by one would have left the base-scenario spread as a
standing source of leaks for every field added later.

## Decision

Introduce a neutral parent rather than special-casing the fallbacks.

- Add `blankBaseScenario` (id `blank-canvas`) to `scenario.ts`: every narrative
  field empty, no stages or rounds, all eight starting metrics at the neutral
  midpoint of 50, and `DEFAULT_SCORING_WEIGHTS`. It is deliberately absent from
  `builtInScenarios` — it parents designs but is not playable itself.
- Add `resolveBaseScenario(id)` to `scenario-packs.ts`, which resolves the
  playable registry plus the blank canvas. `App.tsx` uses it wherever it
  previously searched `builtInScenarios` for a `baseScenarioId`.
- `createBlankScenarioDesign(id, title, timestamp)` no longer takes a base
  scenario. It parents to `blank-canvas` and sets `summary`, `industry`,
  `mandate`, and `constraints` to explicit empty values rather than leaving them
  undefined to inherit.
- Add optional `industry` to `ScenarioDesign`, honored by
  `materializeScenarioDesign` and the blueprint importer, so a from-scratch
  scenario can state its own industry.
- Add `createBlankQuestion` to `scenario-designer.ts`, which constructs a
  question shape directly instead of cloning a built-in template. Both designer
  question-creation paths use it.
- Starting a from-scratch scenario or opening the AI import switches the
  workspace onto the blank canvas, so the question library, threshold guidance,
  and framing fields all come from nothing.

The base-scenario fallback chain from ADR-0014 is unchanged and not superseded.
It now simply resolves to neutral values for from-scratch designs, because the
base itself is neutral.

## Consequences

- A scenario built from scratch inherits nothing authored. Its fields are empty
  because the design says they are empty, not because a fallback was skipped.
- Any field added to `PlayableScenario` in future is neutral for from-scratch
  scenarios by default. This is the main reason for the neutral-parent approach
  over per-field fallback removal.
- AI-imported scenarios are also parented to the blank canvas, so they stand on
  their own framing and metrics rather than an unrelated industry pack's.
- There is no longer any UI path to a pre-filled question draft. "Create
  Question" previously doubled as an implicit "start from a worked example";
  that affordance is gone, deliberately, because it produced questions
  containing another scenario's text. Cloning remains available for custom
  published questions.
- `startingCapital` for a blank design defaults to the blank canvas's
  $25M — a neutral platform default, not industry content, and editable in the
  designer. `validateScenarioDesign` still does not require a positive envelope.
- Fix-forward only. Designs already saved with an industry `baseScenarioId` keep
  that parent and its fallbacks; nothing is migrated. Storage stays compatible
  because `industry` is optional and the envelope version is unchanged.
