# ADR-0026: Thresholds and outcome bands are derived from reachable scores

- Status: Accepted
- Date: 2026-07-28

## Context

`createConfigPreset` set an absolute `successThreshold` of 70 for every
scenario, and `getScenarioThresholdGuidance` recommended a band derived from a
scenario's **starting** metrics (`startingScore + 8` to `startingScore + 28`).
Neither quantity has any relationship to the score a player can actually finish
with.

Playing every decision path of all thirteen built-in scenarios through the
engine shows the reachable range is 44–68. The overall-readiness goal therefore
failed on 100% of paths — 243 of 243 for a five-round scenario, 2,187 of 2,187
for Legacy Transformation. Every run, played perfectly, reported "Mixed
readiness; corrective action required" and 3 of 4 goals met. Because the
recommended band came out as 58–78, the configured 70 sat inside it and
`getThresholdWarnings` stayed silent about a target no player could reach.

The absolute cutoffs in `outcomeBand` (85/70/55/40) had the same defect: with a
ceiling of 68, three of the five bands were unreachable in every scenario.

## Decision

Derive thresholds and outcome bands from the scores a scenario can actually
reach, estimated by playing it.

`estimateReachableScoreRange(scenario, options)` plays greedy best-option and
worst-option passes through the real `submitDecision` / `continueSimulation`
path, so delayed effects, cross-dimension interactions, clamping and
consequence severity are accounted for rather than re-derived. Results are
memoized per scenario object.

- `getScenarioThresholdGuidance` recommends the upper half of that range.
- `calibrateConfigForScenario` places a preset's threshold within it by
  difficulty (resilience 0.65, balanced 0.75, growth 0.85), preserving the
  relative ordering of the presets.
- `outcomeBand` reports positions within the range (0.9 / 0.7 / 0.45 / 0.2)
  instead of absolute cutoffs. A completed run uses the exact question variants
  it drew; guidance samples a fixed list of seeds and keeps the lowest ceiling
  it finds, since variant selection moves the ceiling by a few points.

Scenarios that author `thresholdGuidance` explicitly still win over the
estimate.

## Consequences

Runs are winnable: best play now meets 4 of 4 goals in all thirteen built-in
scenarios, and the balanced preset lands at 57–62 rather than 70.

The estimate is a lower bound, not an exhaustive maximum. Choosing round by
round misses paths that pay off later — in Silicon Horizon, the one scenario
using delayed effects, greedy play reaches 63 where exhaustive search reaches
67. The error makes thresholds slightly easier rather than unreachable, which
is the safe direction. Exhaustive search costs `3^rounds` runs and is not
affordable in a render path.

Threshold guidance is no longer a cheap arithmetic function: it runs roughly
ten short simulations the first time it sees a scenario (~65 ms), memoized
thereafter. Callers on a render path rely on that memoization.

Outcome bands are now relative, so a completed run archived before this change
may report a different band when its report is regenerated. Scores and goal
attainment are unaffected. Scenario designs that captured the old guidance in
their stored `thresholdGuidance` keep it; authored guidance is intentional and
is not migrated.

This does not address the underlying compression of the score range (44–68 of a
0–100 scale) or the dominance of the foundation-first archetype. Those are
content defects, recorded separately in the July 2026 product review, since removed.
