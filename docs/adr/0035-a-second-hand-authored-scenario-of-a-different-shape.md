# ADR-0035: A second hand-authored scenario, of a different shape

- Status: Accepted
- Date: 2026-07-28

## Context

Three engine constants (ADR-0028: saturation, absorption, compounding) and a
search width (ADR-0032) were tuned against hand-authored content, and until now
there was exactly one hand-authored scenario. Silicon Horizon is a
capital-intensive manufacturer: it has a real platform, a board that agrees, a
mandate nobody disputes, and a foundation at the absorption threshold. Every
constant that governs how the simulation behaves had been checked against that
one shape, which is not evidence that it generalizes — it is evidence that it
fits. That was defect 11.

Silicon Horizon was also the last scenario with no scorecard of its own, so it
alone was still judged on the platform's flat weighting after ADR-0030 gave
every other pack one.

## Decision

**Silicon Horizon states its own scorecard.** A fab's board counts production
continuity and export-controlled exposure — `technicalResilience` and
`riskExposure` gain four points each — and discounts delivery speed and
executive consensus to pay for them. Every scenario in the registry now declares
what it is judged on. The test that pins this was strengthened at the same time:
it previously compared `JSON.stringify(scoringWeights)`, which returns
`undefined` for a scenario that has none, so a missing scorecard passed a check
written to catch exactly that.

**A second hand-authored scenario exists, deliberately unlike the first.**
`The Billable Hour` (`src/scenario-billable-hour.ts`) is a 400-partner
professional-services firm, and it inverts Silicon Horizon on the dimensions the
constants actually read:

| | Silicon Horizon | The Billable Hour |
| --- | ---: | ---: |
| Stages | 5 | 6 |
| Foundation at start (gov + res) / 2 | 40 | 29 |
| Leadership alignment | 52 | 32 |
| Workforce trust | 50 | 52, and the currency of every decision |
| Scorecard counts | resilience, exposure | trust, exposure |

The foundation difference is the load-bearing one: it starts below
`ABSORPTION_ONSET`, so ADR-0028's absorption rule applies from the first round
rather than after a build phase. A test asserts that the two authored scenarios
differ in stage count and sit on opposite sides of that threshold, because a
sibling built to the same proportions would confirm nothing.

The content tension is also one no other scenario reproduces: AI attacks the
firm's revenue model directly, so every efficient decision spends workforce
trust, and the board counts workforce trust above everything else.

## Consequences

The constants generalize, on the evidence now available. Without retuning
anything, the new scenario calibrates to a reachable 36–64, best play scores 67
in the top outcome band meeting 4 of 4 goals, worst play scores 33 in the bottom
band meeting none, and it passes every content check. All fourteen scenarios
meet 4/4 on best play across three seeds.

Measured against a naive positional strategy — always take the first option
offered — exhaustive best play gains 2.0 points here against 3.0 in Silicon
Horizon. Comparable, and thinner than the generated packs, which is the honest
reading: hand-authored content is harder to balance than generated content
precisely because nothing about it is systematic.

One property of the engine became visible while balancing it and is worth
recording: in a six-round scenario, a delayed effect scheduled from the final
round never arrives, so the last round is judged entirely on its immediate
effects. That is ADR-0028 behaving as designed, and it means an author has to
balance the closing round differently from every other one.

Four App tests asserted the registry size as a literal (13 scenarios, 9
industry) and one asserted Silicon Horizon's flat weights. All five were updated
— they are manifest assertions, and the manifest changed.
