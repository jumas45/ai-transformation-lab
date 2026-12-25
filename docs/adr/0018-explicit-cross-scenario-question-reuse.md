# ADR-0018: Cross-scenario question reuse is explicit and names its source

- Status: Accepted
- Date: 2026-07-26

## Context

ADR-0017 scoped stage ids to the design that owns them, so a stage's own picker
— which matches on `question.stageId === stage.id` — offers only questions
authored into that stage. That closed an accidental leak, and it also removed the
only route by which a question could be shared between scenarios. ADR-0017
recorded that deliberate reuse would need an explicit affordance rather than an
id coincidence. This is that affordance.

The data model already allowed it. A `ScenarioQuestionReference` carries the
`stageId` it is *placed* into, and `materializeScenarioDesign` groups refs by
that value while resolving each revision by `questionId@version` alone. A
question's own `stageId` is therefore its authoring home, not a constraint on
where it can be used. No engine or storage change was required.

## Decision

Add a per-stage "Reuse from Library" action that opens a dialog listing published
revisions from anywhere, and pins the chosen one into that stage.

- Add `selectReusableQuestions(library, sources, excludeKeys)` to
  `scenario-designer.ts`. It returns published revisions with the titles of every
  scenario already using them, excludes revisions the target stage already pins,
  and orders by source scenario then question title. Pure and independently
  tested.
- The pool spans **every** built-in pack plus all custom questions — not just the
  scenario being authored. Anything less would make "the library" mean something
  different here than the author's mental model of it.
- Provenance is shown per row (origin chip, version, and the scenarios using the
  revision, or "Not used in any scenario yet"). Reuse without visible provenance
  is what made the ADR-0017 bug indistinguishable from a feature.
- The dialog mirrors `ScenarioPickerDialog`: search over question and scenario
  name, arrow-key and Enter selection, Escape, and click-outside.

**Consequence that required fixing in two places:** once a stage can pin a
question that is not in its own base scenario's library, every code path that
resolves a pinned ref back to a revision must resolve against the same wide pool.
Two did not, and both failed silently:

- `App.tsx` built the materialize library from the design's base scenario only,
  so a published design pinning a borrowed question threw inside
  `materializeScenarioDesign` and was swallowed by the surrounding `catch`,
  removing the scenario from the simulator with no error. It now resolves against
  every pack plus custom questions.
- The scenario builder's stage list resolved selected questions against the
  workspace library, so a borrowed question was pinned and counted by validation
  but rendered as though the stage were still empty.

## Consequences

- Reuse is opt-in per stage and always attributed. Nothing is offered to a stage
  implicitly.
- Pinning stays by exact revision, so a borrowed question cannot change
  underneath the scenario that borrowed it — the ADR-0005 guarantee applies
  unchanged across scenario boundaries.
- Deleting a custom question that another scenario borrowed is governed by the
  existing usage-count and confirmation flow. That flow counts usage within the
  scenarios scoped to the open workspace, so a borrow from a different base
  scenario is not yet reflected in the count shown before deletion. Worth
  revisiting if it bites; the deletion itself is already confirmed and
  non-cascading.
- Built-in questions can now be pinned into custom scenarios across packs. They
  remain read-only; reuse pins them, it does not copy or unlock them for editing.
- The pool is rebuilt from all 13 packs on change of the custom-question set.
  It is memoized and the packs are static, so cost is bounded and small.
