# ADR-0012: Per-Metric Scoring Weights

- Status: Accepted
- Date: 2026-07-25
- Supersedes: ADR-0011

## Context

ADR-0011 made scoring weights scenario content but exposed only two controls:
Positive Outcomes and Risk and Debt, spread evenly across their six and two
metrics. Authors asked to weight each of the eight metrics individually (for
example, to emphasize workforce trust without also raising the other positive
metrics). The two-group model could not express that.

## Decision

Scoring weights become a per-metric map: one non-negative weight for each of the
eight metrics. Risk exposure and transformation debt still count inverted
(100 − value), so their weight rewards keeping them low. The overall score is
the weight-weighted sum of each metric's contribution divided by the total
weight. Authors edit all eight weights in advanced scoring settings, and they
must total 100% to publish.

The default is 12.5% per metric. Because the previous 75/25 split already gave
every metric equal 12.5% influence, the default reproduces prior scores exactly.

Weights remain scenario content, not run settings, and are still stored on the
scenario version and run snapshot, preserving ADR-0011's comparability and
determinism guarantees.

Backward compatibility: `resolveScoringWeights` normalizes any stored value into
a per-metric map. Two-group weights saved before this change are expanded by
spreading each group's total evenly across its metrics, which reproduces the
original score exactly, so existing scenarios and saved runs are unaffected.

## Consequences

- Authors can tune the influence of any individual metric.
- Existing scenarios and saved runs score identically; no data migration is
  required because expansion happens on read.
- The advanced settings panel now has eight inputs and a live total that must
  equal 100% before publishing.
- Analytics comparing runs must continue to include scenario version and the
  full per-metric weights.
- ADR-0011 is superseded; its two-group control no longer exists in the UI,
  though its stored shape is still read for backward compatibility.
