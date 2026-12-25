# ADR-0036: Calibrated presets stay within threshold guidance

- Status: Accepted
- Date: 2026-10-04

## Context

The setup screen warns when a threshold is outside the range
`getScenarioThresholdGuidance` recommends for the scenario. Applying a preset
could trigger that warning on its own, before the user changed anything. The
app was contradicting its own recommendation.

There were two causes:

- `calibrateConfigForScenario` moved only the success threshold and workforce
  floor (ADR-0026, ADR-0027). The risk and debt limits stayed at the preset's
  fixed numbers (Balanced: 72 and 68). Their guidance, though, is relative to
  where the scenario starts. Trust at Scale starts with risk exposure at 32, so
  its recommended risk limit is 42–70, and Balanced's 72 sits outside it.
- The success threshold and workforce floor are placed within a reachable range
  estimated at the preset's consequence severity. Guidance uses the default
  severity. Growth's severity widens the reachable range, so its workforce floor
  for Trust at Scale landed above the recommended maximum.

## Decision

`calibrateConfigForScenario` clamps all four calibrated thresholds into the
scenario's threshold guidance, moving each to the nearest recommended value.

## Consequences

Every preset applied to every built-in scenario now produces no warnings. A test
asserts this for all three presets across the registry.

Clamping is monotonic, so the preset ordering (Resilience ≤ Balanced ≤ Growth)
is preserved. Presets can now coincide at a range boundary, though.

Thresholds a user enters by hand are not clamped. A deliberately aggressive or
permissive target still produces the non-blocking warning, as before.

Scenarios with authored `thresholdGuidance` clamp to the authored ranges.
