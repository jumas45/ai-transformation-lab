# ADR-0011: Scenario-Versioned Scoring Weights

- Status: Superseded by ADR-0012
- Date: 2026-07-25

## Context

The default overall score weights positive outcomes at 75% and inverted risk
and debt at 25%. Because the two groups contain six and two metrics
respectively, this gives every metric equal 12.5% influence. Some training
contexts need to emphasize risk and debt differently, but per-run editing would
weaken comparability and make assessment results easier to manipulate.

## Decision

Scoring weights are scenario content, not participant run settings. Built-in
scenarios retain the 75/25 equal-metric default. Authors may clone a playbook
and change Positive Outcomes and Risk and Debt weights in collapsed advanced
settings. The two values must be non-negative and total 100%.

Published custom scenarios and saved run snapshots retain their scoring
weights. Reports, live progress, threshold guidance, and counterfactuals use
the scenario snapshot's weights so results remain deterministic.

## Consequences

- Organizations can create context-specific scoring without changing built-in
  benchmarks.
- Results are comparable only within the same scenario version and weighting.
- Existing scenarios without stored weights safely use 75/25.
- Future analytics must include scenario version and scoring weights when
  comparing runs.
