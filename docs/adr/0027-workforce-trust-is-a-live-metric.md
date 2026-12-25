# ADR-0027: Workforce trust is a live metric with a derived floor

- Status: Accepted
- Date: 2026-07-28

## Context

The workforce-trust goal never failed. Playing every decision path of all
thirteen built-in scenarios showed `workforceTrust` finishing at exactly its
starting 50 in twelve of them, on every path: none of the option templates in
`scenario-packs.ts` carried a `workforceTrust` effect, so the metric was a
constant. The one scenario that moved it, the hand-authored Silicon Horizon,
finished between 42 and 57 — still never below the preset floor of 30.

So three of the four goals discriminated between runs and the fourth was
decoration, even though every pack devotes a stage to "Bring the workforce with
you". The risk and debt limits, by contrast, failed on roughly 10% and 3% of
paths.

The floor itself had the defect ADR-0026 describes for the success threshold: a
fixed number, blind to the scenario. Deriving it alone would not have helped,
because a range of zero cannot separate anything.

## Decision

Give the generated option archetypes a workforce effect, and derive the floor
from the trust that play actually produces.

Each of the three option templates now carries a `workforceTrust` delta sized by
archetype: a bounded, owned commitment earns trust (+3), foundation work earns a
little (+1), and pushing scale onto teams that must absorb it costs trust (−5,
−3 for a pause). The deltas are deliberately small; they accumulate over five to
seven rounds into a range of roughly 20 to 65, in line with the spread the
authored scenario was designed around.

`estimateReachableWorkforceRange` reports that range, and
`calibrateConfigForScenario` places the floor within it using the same preset
difficulty as the success threshold. The top of the range is the trust a
score-optimal run keeps, not the most a player could hoard by chasing the metric
— a floor above that would make two of the player's own goals compete.
`getScenarioThresholdGuidance` recommends the upper half of the range, so a
floor low enough to be met however the run is played now draws a warning.

Both ranges come from the probe passes ADR-0026 already runs, so calibration
costs no additional simulations.

## Consequences

The workforce goal now separates strong play from weak play: under the
calibrated balanced preset, best play meets it and worst play fails it in all
thirteen scenarios. Floors land at 48–55 rather than 30.

A metric that moves also widens the reachable score range, from 44–68 to 39–70.
Legacy Transformation can now reach exactly 70, so 70 is no longer an
out-of-reach threshold everywhere — the calibration test that used it as an
example of one now derives an unreachable value instead of hard-coding it. This
is a partial, incidental improvement to the score compression recorded in
the July 2026 product review, since removed, not a fix for it.

Runs archived before this change keep the metrics they were played with; their
scenarios are re-read from the registry when a report is regenerated, so a
replayed counterfactual can differ from what the original run saw. Scenario
designs authored in the app are unaffected: their options carry whatever effects
their author gave them.

The dominance of the bounded-pilot and foundation archetypes is untouched. The
new deltas follow the existing ordering rather than correcting it.
