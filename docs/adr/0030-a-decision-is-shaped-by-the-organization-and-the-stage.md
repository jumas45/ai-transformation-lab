# ADR-0030: A decision is shaped by the organization taking it and the stage it is taken in

- Status: Accepted
- Date: 2026-07-28

## Context

ADR-0028 made what an option is *worth* depend on the state of the run. It left
untouched how many different options there were. The July 28 review measured the
result: 408 questions across thirteen scenarios still reduced to **39 distinct
effect vectors**, because twelve of the packs were generated from nine option
templates with industry nouns substituted into the narrative. Every generated
scenario therefore taught the same sequencing arc, and the industry framing was
cosmetic with respect to scoring — a player who learned Cloud Velocity had
learned Grid Intelligence (defect 8).

The same review recorded the reason the framing could not matter: every generated
pack started from the same eight numbers and the same default scoring weights,
leaving per-scenario levers that already existed entirely unused (defect 9). A
bank and a seed-stage startup opened their runs from an identical position.

The two are one defect seen from two ends. Adding option templates without
changing where scenarios start would produce more decisions that still play the
same everywhere; changing where scenarios start without adding options would
change the numbers a fixed set of nine decisions produced.

## Decision

Make a generated decision the product of three things rather than one.

**Every pack declares its posture.** `ScenarioPackDefinition` gained a required
`posture`, so `createScenarioPack` no longer hard-codes one set of starting
metrics. Required rather than optional: a pack that does not state where its
organization stands plays like every other pack however differently it is
narrated. Trust at Scale opens with governance 52 and delivery momentum 30;
Runway to Responsible Scale opens with the reverse. Because ADR-0028's absorption
rule scales what exposure costs by the foundation already built, and its
compounding rule needs a foundation to stand on, the same option is a different
decision in each.

**The stage a decision belongs to moves the dimension that stage is about.**
`STAGE_EMPHASIS` adds one effect per stage position, pulling careful options and
fast ones in opposite directions: a decision taken while bringing the workforce
along moves workforce trust, one taken while governing scale moves risk exposure,
one taken while proving durable value moves delivery momentum. Four of the seven
stages reward the careful option and three reward the fast one. That split is
deliberate — an emphasis that always rewarded caution would hand the run straight
back to the single foundation-first strategy ADR-0028 removed, which is exactly
what the first sizing of this table did.

**A question offers three of five shapes, not three of three.** Alongside commit,
build, and scale, generated questions can now offer:

- *Buy the capability from a partner* — momentum and value now, paid for in
  technical resilience and transformation debt, with a fast payoff after one
  round and a reckoning after three. The late entry means buying speed in the
  closing rounds is genuinely cheap and buying it early is not, which is the
  opposite of how foundation work behaves.
- *Stop it and redirect the capacity* — gives up value and momentum to clear debt
  and exposure, and returns the freed capacity two rounds later.

Which three a question offers follows what it is asking: a delivery bottleneck
puts stopping and buying on the table, a question about accountability puts
stopping and accelerating there.

Runway to Responsible Scale gained a fifth stage. At four rounds there was no
window in which a scale decision could return before the run ended, so foundation
work played straight through was the unbeatable strategy — the defect ADR-0028
exists to prevent, surviving in one scenario because it was too short.

**The workforce floor moved down its range.** `WORKFORCE_PLACEMENT` (0.7) now
scales where `calibrateConfigForScenario` places the floor relative to where it
places the success threshold. The probe behind both ranges plays greedily, and
that biases the two ends in opposite directions: it understates the score good
play reaches (ADR-0026) and *overstates* the workforce trust good play keeps,
because a run played for score spends trust a round-by-round pass never does.
With the packs differing by posture, score-optimal play in several of them now
scales early and pays for it in trust, and the floor at the old placement asked a
player to hold trust their own best-scoring run gives up. It was met or missed
depending on which question variants a seed happened to draw.

The bar in `src/scenario-quality.ts` and the authoring prompt moved with the
content: a scenario whose questions all reduce to the same effect vectors now
imports with a warning, and the prompt tells the model to change the moves from
stage to stage, names the partner and redirect shapes, and asks that each stage
move its own dimension.

## Consequences

The registry now holds **107 distinct decisions across 1,242 options**, against 39
across 1,224. Distinct option *titles* went from 39 to 41: the narrative is still
templated, and only the decisions underneath it are not. That gap is recorded as
an open defect rather than presented as solved.

No fixed single-archetype strategy wins any scenario, and the highest-scoring
path now contains a scale decision in **13 of 13** — while the speed archetype is
the highest-scoring *immediate* move in **0 of 414** questions. The gap between
those two numbers is the model: pace is never what the current round rewards and
is often what the run needs.

Where the fast move belongs is no longer the same everywhere. The most valuable
round for a single scale decision is round 1 in Trust at Scale and Grid
Intelligence, which open with a foundation already built, and round 4 or 5 in
Legacy Transformation and Shadow AI Crisis, which do not. `src/test/decision-model.test.ts`
asserts that spread directly.

Two tests in that file were rewritten, because the property they encoded is what
this change removes. "Leaves no single archetype as the winning strategy" checked
that a *build-then-scale* sequence beat every fixed strategy; it now searches
every path, because build-then-scale is no longer the right sequence in packs
that start with a foundation. "Makes scaling correct after the foundation is
built and wrong before it" is now scoped to packs that start below the absorption
onset, which is where the claim was always true. Both also compare unrounded
scores: the margins between strategies here are often under a point, and
`calculateOverallScore` rounds them into ties.

Measured as the July review measured it — exhaustive play, Balanced preset — the
registry spans **39–71**, against 44–74. The band is two points wider and sits
lower, because the packs no longer all open from the same comparatively strong
position; several now start weak on purpose. Best play still meets 4 of 4 goals
and lands in the top outcome band in all thirteen, and worst play lands in the
bottom band in all thirteen.

The three engine constants from ADR-0028 were not retuned, and the postures were
chosen to keep every metric inside the bands that ADR assumes. Starting
governance and resilience now straddle the absorption onset by design, so a
mature organization absorbs some exposure from the opening round — the engine
comment that every scenario starts below the onset no longer holds, and the
absorption a run gets is now partly inherited rather than entirely earned.
