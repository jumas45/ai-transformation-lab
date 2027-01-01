# Built-in Scenario Packs

The local MVP includes fifteen playable scenarios. Every scenario uses ordered,
non-branching stages, a deterministic question pool, evidence-backed choices,
simulated consequences, coaching, practical actions, save/resume, history, and
executive reporting.

## Industry scenarios

| Scenario | Context | Stages |
|---|---|---:|
| Silicon Horizon | Semiconductor manufacturing | 5 |
| The Billable Hour | Professional services | 6 |
| Cloud Velocity | SaaS | 6 |
| Trust at Scale | Financial services | 5 |
| Care, Capacity, and Confidence | Healthcare | 5 |
| Intelligent Operations | Manufacturing | 5 |
| Public Value, Responsible AI | Government | 6 |
| Margin and Momentum | Retail | 5 |
| Grid Intelligence | Energy | 5 |
| Runway to Responsible Scale | Startup | 5 |

## Reusable core scenarios

| Scenario | Primary challenge | Stages |
|---|---|---:|
| Shadow AI Crisis | Convert uncontrolled adoption into a governed value program | 5 |
| Cost-Cutting Mandate | Produce credible savings without destroying trust or capability | 5 |
| Innovation First | Build differentiated growth options under uncertainty | 5 |
| Legacy Transformation | Simplify fragmented technology and operating practices | 7 |
| Agents in Production | Decide what AI agents may do, and who answers for them | 5 |

## Content contract

Each stage includes:

- a clear executive decision and strategic tension
- at least two evidence items
- six seeded question variants that reframe the same decision
- at least three credible choices
- budget and metric consequences
- an enterprise-framework mapping
- coaching and a practical next action

Built-in definitions live in `src/scenario-packs.ts`. Three scenarios are
hand-authored, with individually written consequences: Silicon Horizon in
`src/scenario.ts`, The Billable Hour in `src/scenario-billable-hour.ts` and Agents
in Production in `src/scenario-agentic.ts`. The remaining twelve use a shared content contract so the interaction model stays
consistent across industries. Four of each stage's questions add current pressure
tests covering evidence, external change, constrained delivery capacity, and
executive accountability.

The first two authored scenarios are deliberately different shapes, because the engine
constants that govern how decisions behave were tuned against the first one and a
sibling built to the same proportions would confirm nothing (ADR-0035). Silicon
Horizon is capital-intensive, with a real platform, an aligned board, and a
foundation at the threshold where the engine starts absorbing exposure. The
Billable Hour is a partnership with almost no platform, partners who disagree,
and a foundation below that threshold — so it is exposed from the first round,
and its board counts workforce trust because in a firm the people are the asset.

Three things decide what a generated question actually offers (ADR-0030):

- **The organization's posture.** Every pack declares its own starting metrics —
  a bank with mature governance and no delivery speed, a startup with the
  reverse. Because the engine scales what a decision costs by the foundation
  already built (ADR-0028), the same option is a different decision in each.
- **The stage.** What a stage is about is what its options move: decisions taken
  while bringing the workforce along move workforce trust, decisions taken while
  governing scale move risk exposure. Careful and fast options are pulled in
  opposite directions. A real deadline favors the fast one and a movable date
  does not (ADR-0040).
- **The shapes on the table.** Five, not three: commit within a boundary, build
  the foundation, scale fast, buy the capability from a partner, and stop the
  workstream to redirect its capacity. Which three a question offers depends on
  what it is asking.

- **Asking about the date.** In 14 of the 15 scenarios, a question with a date
  has a fourth option: ask to move the date (ADR-0045, ADR-0046). Agents in
  Production has no dated questions, so it does not need one. Each scenario asks
  in its own words, and the wording is the same for both kinds of date. A movable
  date moves. A real one does not, which costs days and goodwill. The reply
  appears after the choice. The wording, the replies and the tuning for each
  scenario are in `DATE_REQUESTS` in `src/scenario-deadlines.ts`, with one reply
  per stage for each kind of date.
- **What the move is called.** A move is named and described for the stage it is
  offered at, not for its shape (ADR-0033). Buying a partner in to set the
  mandate and buying one in to land a committed number score differently, so
  they read differently: each distinct decision has its own title, and a summary naming the outcome actually being pursued.

The shapes differ in what they return and when, so which of them is right depends
on the state the run has reached. `tools/decision-structure.mts` reports how many
distinct decisions the registry actually contains.
