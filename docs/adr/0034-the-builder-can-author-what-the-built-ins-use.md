# ADR-0034: The builder can author what the built-ins use

- Status: Accepted
- Date: 2026-07-28

## Context

ADR-0031 gave `ScenarioBlueprint` and `ScenarioDesign` a `startingMetrics`
field, which closed the schema half of the problem: an AI-generated scenario
could finally state the organization it was about. It left two gaps, recorded
together as defect 14.

The Scenario Designer had a scoring-weights panel and no equivalent for
starting metrics. A posture that arrived through the AI import path survived
editing and cloning but was invisible in the builder, and a scenario started
from the blank canvas could not state one at all — it kept the canvas's
placeholder of 50 across all eight metrics.

Separately, `assessScenarioQuality` ran only inside `importScenarioBlueprint`.
Every content rule the built-ins are held to (ADR-0029) applied to scenarios
that came from a model and to none that came from a person. The draft most
likely to fall short — an empty one, built by hand, by someone who has not read
the ADRs — was the only one never checked.

## Decision

Both surfaces are the same surface, and both are now present.

- **A starting-position editor** sits in Advanced scenario settings above the
  weights it belongs with, one 0–100 input per metric, seeded from the base
  scenario on open exactly as the weights already are. It warns inline when all
  eight are the same value.
- **The quality report is derived from the open draft** rather than stored from
  the last import. It is a `useMemo` over the draft, the base scenario, and the
  reuse library, so it updates as the scenario is built and applies equally to
  hand-built and imported work. The import path no longer pushes warnings into
  state; there is one code path and one panel.
- **Stages with no resolvable question are dropped before assembling.**
  `materializeScenarioDesign` throws on an empty stage, which is right for the
  player and wrong for a draft still being written. Filtering first means an
  incomplete design still gets judged on the parts that exist, and the publish
  gate continues to be the thing that says a stage is empty.
- **The posture check moved above the no-options early return** in
  `assessScenarioQuality`. It is a property of the scenario rather than of its
  questions, and a draft with no questions yet is exactly when hearing it is
  most useful — while it can still shape what gets written.

## Consequences

The quality panel now appears on drafts that never triggered it before,
including any from-scratch scenario, which will say "every metric starts at 50"
until the author sets a posture. That is the intended behaviour and it is the
first thing a new scenario is told.

Its heading changed accordingly. It read "This scenario is playable, but N
things keep it below the built-in scenarios", which is false for a draft with no
questions in it; it now states the count and that nothing in it blocks saving or
publishing.

Deriving rather than storing costs a `materializeScenarioDesign` on every change
to the draft, which clones the base scenario. That is acceptable at the size of
a design and is why it is memoized rather than computed in the render body
alongside `publishErrors`.

The Designer does not validate the posture beyond the inline flat warning;
`validateScenarioDesign` already rejects values outside 0–100 (ADR-0031), and
whether a posture is *plausible* is a judgment the static checks explicitly do
not make (ADR-0029).
