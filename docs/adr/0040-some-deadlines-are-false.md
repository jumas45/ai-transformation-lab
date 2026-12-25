# ADR-0040: Some deadlines are false, and shallow rules must fail

- Status: Accepted
- Date: 2026-12-25

## Context

ADR-0039 gave half the generated questions a deadline and always rewarded speed
there. A bot that went fast whenever a deadline appeared, and built foundations
otherwise, then met every goal in 75% of 2,400 runs over 12 scenarios. The test
only covered repeating one choice, so it did not notice.

## Decision

- Each stage has two dates. One is real. The other sounds as pressing, and its
  evidence says who chose it or that it can move. Rushing for a movable date
  costs value, alignment and trust; taking the time pays.
- Which one appears turns with the scenario, stage and question. The card title,
  summary and option trade-offs are the same for both, so only reading tells.
  Coaching explains it after the choice.
- Tests hold both sides. Six shallow rules, including always cheapest and always
  dearest, may meet every goal in at most half of 24 draws. A scripted player
  who acts on the evidence must meet them in at least 70%.
- Preset difficulty rises to 0.75, 0.85 and 0.92 of the reachable range
  (resilience, balanced, growth).

## Consequences

- Calibrated goals are harder and scores are not comparable with earlier runs.
- Silicon Horizon, Margin and Momentum and Shadow AI Crisis have small scorecard
  shifts to keep ADR-0037's margin.
- Adding a stage means writing two dates for it.
- The reading player is a script written with the content. It shows the content
  is consistent, not that real leaders would choose the same way.
