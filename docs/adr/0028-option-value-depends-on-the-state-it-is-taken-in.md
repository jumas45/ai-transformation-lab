# ADR-0028: Option value depends on the state it is taken in

- Status: Accepted
- Date: 2026-07-28

## Context

The July 26 product review, since removed, found that the
speed/risk option was the highest-scoring choice in none of the 408 questions,
and that playing "always take the aggressive option" scored the same as playing
the worst available option in twelve of the thirteen scenarios. It also found
that 4 of 1,224 options carried a delayed effect, all four in the hand-authored
scenario, so twelve scenarios had no second-order consequences at all.

The two findings are the same finding. With every consequence landing in the
round the decision is taken, the best move is whichever option has the largest
immediate sum, in every state, for the whole run. A player who learns "prefer
governance and foundations, avoid speed" in round one has solved all thirteen
scenarios. That is a quiz with a correct answer, not a simulation of a tradeoff.

Neither could be fixed alone. Second-order consequences without state-dependence
just move the dominant option one round later. State-dependence without
second-order consequences has nothing to be dependent on, because a decision
that is over when it is taken has no future to be right or wrong about.

## Decision

Make what an option is worth depend on the state of the organization taking it,
in three parts.

**Effects saturate.** An effect that pushes a metric within `SATURATION_BAND`
(30) points of the limit it moves toward lands proportionally weaker. Every
scenario starts every metric outside both bands, so the first move on a
dimension is worth exactly what its author says; the fourth is not. Stacking one
archetype now runs out of room, which is what stops any single strategy from
winning a run outright.

**Governance and resilience absorb exposure.** The risk and debt a decision
creates is scaled by how much foundation the run has built, from full impact at
the level scenarios start from down to `MIN_ABSORPTION` (30%). This is the rule
that gives the fast option a situation in which it is correct: the same decision
is unaffordable in round two and affordable in round five, and nothing about the
option changed.

**Momentum on a foundation compounds.** The existing penalty for momentum
without governance gained its mirror: past a foundation of 50 and momentum of
60, a run gains value and workforce trust and sheds debt each round it holds the
state. The threshold is reachable with two rounds of foundation work so the
shortest scenario in the registry can still get there in time to use it.

Alongside these, the content changed. All nine generated option templates and
all 26 of Silicon Horizon's hand-authored options now carry a `delayedEffects`
entry — 1,224 of 1,224, up from 4 — and the three archetypes were re-sized so
they pay differently rather than by different amounts: scale returns the most and returns it after one round, foundation work
returns least directly and takes two, and a bounded commitment returns least but
costs least. The bounded pilot also gained a transformation-debt cost, because
it was previously improving five metrics for almost nothing, which made breadth
alone the winning strategy.

The calibration probe (ADR-0026) had to change with it. It chose each round by
the score the decision left behind, which now ranks an option that mortgages the
next two rounds above one that pays for them — enough to invert the probe and
collapse Cloud Velocity's reachable range to a single point. It now chooses by
the score a state is worth once the effects it has scheduled arrive, ignoring
effects due after the final round because those never land.

## Consequences

No fixed single-archetype strategy wins any scenario. On the seed
`tools/decision-structure.mts` uses, a build-then-scale sequence beats the best
fixed strategy by 1.4 to 5.8 points in all thirteen, and one scale decision is
worth up to 2.4 points taken in the middle of a run while costing 2.6 to 5.5
taken in the opening round. The highest-scoring path in a generated scenario now
contains foundation work, a scale decision, and a consolidating one — the margins
are small, and they are the whole decision.

Measured the way the July review measured it — exhaustive play under the
Balanced preset — the registry now spans 44–74 rather than 44–68. The floor is
unchanged and the ceiling is six points higher, so the 0–100 scale the UI
presents is less of an overstatement, though still far from filled.

The score-optimal path is no longer the risk-minimal one: the run that scores
highest now spends risk and workforce trust on its scale decision rather than
avoiding both. It still stays inside the balanced preset's limits — the
exhaustive best run meets 4 of 4 goals and lands in the top outcome band in all
thirteen scenarios, and the exhaustive worst meets 0 of 4 in the bottom one — but
the margin between winning well and overreaching is now something a player can
lose, which it was not before.

`src/test/calibration.test.ts` searches every path rather than playing one
greedy pass. A greedy player was a fair model of good play when consequences
were immediate; with second-order effects it models someone who ignores every
consequence they signed up for, and it stopped reaching thresholds derived from
a probe that does not. The scenarios are small enough (3^rounds) for the walk to
cost about a second.

Runs archived before this change keep the metrics they were played with. Their
scenario is re-read from the registry when a report is regenerated, so a
replayed counterfactual can differ from what the original run saw.

Silicon Horizon's consequences are authored one by one rather than by archetype,
which is the point of keeping one hand-written scenario: the aggressive options
carry both a fast payoff and a separate reckoning two rounds later — ten pilots'
duplicated tooling, operators leaving with the knowledge the models needed, a
platform that stops being realistic to leave. Writing them surfaced two
dominated options the register had not recorded: the volunteer champion network
and the manager coaching network were worse than their structural alternatives
on every metric, because the model had no way to express a payoff that arrives
slowly, which is the only thing those options are. Both now earn workforce trust
that keeps compounding, which is what makes them worth choosing.

The three constants are tuned to the registry as it stands — five- to
seven-round runs starting near the middle of every dimension. A scenario with
very different starting metrics or length may need them revisited;
`tools/decision-structure.mts` is what to check that with.
