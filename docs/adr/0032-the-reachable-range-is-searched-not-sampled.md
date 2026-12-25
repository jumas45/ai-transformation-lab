# ADR-0032: The reachable range is searched, not walked once

- Status: Accepted
- Date: 2026-07-28

## Context

ADR-0026 derives every threshold and outcome band from the score a scenario can
actually reach, estimated by `probeMetrics`: a single pass that takes, at each
round, whichever option leaves the best committed score. That was accurate
enough when options paid off immediately. ADR-0028 put a second-order
consequence on every option, and ADR-0030 made what an option is worth depend on
the organization taking it — after which a round-by-round choice is not a good
player. It cannot take the option that costs something now to be worth more in
two rounds, because at the moment of choosing, that option looks worse.

Measured on an identical question mix, the greedy pass undershot the true
ceiling by up to 12 points and overshot the true floor by up to 18. Every
threshold derived from it was correspondingly easier than its preset difficulty
claims, and the register recorded it as defect 10.

The compounding problem was that corrections had started to accumulate on top of
the approximation rather than in place of it. `WORKFORCE_PLACEMENT` (ADR-0030)
lowered the workforce floor by a flat 30% because the greedy probe "overstates
the trust good play keeps", and the guidance floor had been dropped from the
middle of its range to 0.4 for the same reason. Two constants existed to absorb
one estimation error, and neither was measurable against anything.

## Decision

`probeMetrics` carries the best `PROBE_BEAM_WIDTH` partial runs forward at each
round instead of one, ranked on committed score, and picks the extreme of the
final frontier by the metrics a run actually ends with.

- **Width 8.** Measured against exhaustive play on every built-in scenario:
  width 1 was off by up to 12, width 4 by up to 5, and width 8 matches
  exhaustive play in twelve of thirteen scenarios and lands one point short in
  the thirteenth. Cost is rounds x width x options, where searching every path
  is 3^rounds. The calibration suite went from 1.8s to 4.2s.
- **A bound, not a proof.** A beam can still be pruned off the single best path,
  so the estimate is still conservative — but by a point rather than by twelve,
  and the test that pins this allows exactly one point of slack in the safe
  direction and none in the optimistic one.
- **Both corrections are deleted.** `WORKFORCE_PLACEMENT` is gone and the
  workforce floor is placed at preset difficulty like the success threshold;
  the guidance floor returns to the middle of its range. With an accurate probe
  neither is needed: best play meets all four goals in all thirteen scenarios,
  and worst play meets at most one, across three seeds.

## Consequences

Thresholds are harder than they were, which is the point: they now sit where the
preset says. Calibrated success thresholds rose by up to several points in the
scenarios where the greedy pass had been most wrong, so a run that used to clear
the bar on a mediocre path may no longer.

Two test changes follow from this, and are recorded here rather than left to be
noticed in a diff:

- **`leaves a score-optimal run room to spend workforce trust` is removed.** It
  asserted that the workforce floor sits lower in its range than the success
  threshold sits in its own — that is, it asserted the existence of
  `WORKFORCE_PLACEMENT`. It was a test of the compensation, not of the product,
  and with the compensation gone the inequality it checks is false by
  construction. The property it was protecting — that best play can meet the
  workforce goal without giving up score — is stated directly by
  `meets every goal on best play` and `fails the workforce goal on weak play`.
- **`meets every goal on best play` now runs across three seeds.** The
  regression that motivated `WORKFORCE_PLACEMENT` was seed-dependent: the goals
  were met on the suite's seed and missed on the tools' seed. Verifying the
  removal on one seed would have repeated exactly that mistake.

The beam is still an estimate, and it is still the only thing standing between a
content change and a mis-calibrated scenario. `tools/calibration-report.mts`
remains the way to see the numbers themselves on a different seed.
