# ADR-0017: Stage ids are scoped to the scenario design that owns them

- Status: Accepted
- Date: 2026-07-26

## Context

A `QuestionRevision` records which stage it belongs to as a bare `stageId`
string, and a `ScenarioDesign` pins questions through `questionRefs` entries
carrying the same `stageId`. The stage id is therefore the only key that
associates a question with a stage.

The question library, however, is global. `ScenarioDesigner` builds it as
`[...customQuestions, ...builtIns]`, where `customQuestions` is every custom
question in `localStorage` across every scenario ever authored. Each stage's
"Add a question to this stage" picker then filters that library on
`question.stageId === stage.id` alone.

Both from-scratch and AI-imported scenarios named their stages with a bare
ordinal: `createBlankScenarioDesign` emitted `stage-1`/`stage-2`, and
`blueprintToScenarioRecords` emitted `stage-${index + 1}`. Every such scenario
therefore shared one stage-id namespace, and the picker could not tell one
scenario's `stage-1` from another's. A newly created from-scratch scenario
offered, in its Stage 1 pool, every question the author had ever published
against any `stage-1` anywhere in the library.

This was the last leak of the class ADR-0016 set out to close. ADR-0016 removed
inheritance of authored *content* by parenting from-scratch designs to a neutral
`blank-canvas`; it did not address identity collisions, which reintroduced other
scenarios' questions through a different route. Scoping the picker to the current
stage (an earlier change, noted in the changelog) narrowed the symptom without
fixing the cause, because the scope key itself was ambiguous.

## Decision

Make stage ids unique across scenarios, not merely within one.

- Add `scenarioStageId(designId, position)` to `scenario-designer.ts`, returning
  `${designId}-stage-${position}`. Design ids are already unique
  (`scenario-${Date.now()}`), so the stage id inherits that uniqueness.
- Use it in the three places that mint a stage id: `createBlankScenarioDesign`,
  `blueprintToScenarioRecords` (the AI importer), and the designer's Add Stage
  action.
- Leave `duplicateScenarioStage` as it is. It already seeds from the source
  stage's id, which is now namespaced, so a duplicate is namespaced too.

Built-in scenarios keep their hand-authored stage ids. They are unique by
authorship and their questions are meant to be shared within their own pack.

## Consequences

- A scenario built from scratch starts with genuinely empty stage pools. Nothing
  can appear in them except questions authored into that scenario.
- Cross-scenario question reuse via stage-id collision is gone. It was never an
  intended feature — it was indistinguishable from a bug, since the author had no
  way to see which scenario an offered question came from. Should deliberate
  reuse be wanted later, it needs an explicit affordance (pick a source scenario,
  then a question) rather than an id coincidence.
- Fix-forward only, and deliberately not migrated. Designs already saved with
  bare `stage-N` ids keep them, keep their pinned `questionRefs`, and keep
  playing identically, because a design's stages and its refs are internally
  consistent whatever the ids look like. Those designs also keep the old
  collision behavior among themselves; a migration would have to rewrite stage
  ids inside both stored designs and stored questions, and the reward is not
  worth rewriting immutable published revisions.
- Stage ids are now long and non-obvious. They are internal identity, never
  authored or displayed — the UI shows stage titles and ordinals — so this costs
  nothing in readability. The same reasoning applies here as for question ids.
- Storage stays compatible. No envelope version change; nothing about the shape
  of a stage or a question reference changed, only the string content of new
  ones.
