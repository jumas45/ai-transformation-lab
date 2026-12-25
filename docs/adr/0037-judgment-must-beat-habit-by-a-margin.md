# ADR-0037: Judgment must beat habit by a margin

- Status: Accepted
- Date: 2026-12-25

## Context

In six of fourteen built-in scenarios, repeating one habit (the same archetype,
or the same option position in authored scenarios) scored within one point of the
best possible path. The existing test only required best play to be strictly
higher, so a margin of 0.07 passed.

## Decision

Best play must beat every single habit by at least 1 point on three seeds
(`src/test/decision-margin.test.ts`). Each failing scenario moves a small amount
of scorecard weight, mostly from defensive measures to value or delivery. Grid
Intelligence instead keeps resilience and risk high and discounts workforce
trust and leadership alignment. No option effects or engine rules change.

## Consequences

- Scores and calibrated thresholds change for those six scenarios, so results
  are not comparable with runs played before this change.
- The weights were chosen by search to clear the bar. They are game balance, not
  evidence about how real boards weigh these measures.
- The 1-point bar is a judgment call. Margins remain small in absolute terms.
- Scorecard tuning is a coarse tool. Per-scenario option authoring would widen
  margins with less distortion.
