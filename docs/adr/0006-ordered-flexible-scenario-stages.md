# ADR-0006: Ordered Flexible Scenario Stages

- Status: Accepted
- Date: 2026-07-25

## Context

The first playable scenario used five fixed stages derived from the Silicon
Horizon transformation journey. That sequence was useful for the MVP but was
not a universal model for every industry, workshop, or organization. Authors
need to create shorter or longer experiences without editing code.

Conditional branching was considered, including decisions that change later
questions or available choices. Branching would add substantial authoring,
testing, explanation, replay, and maintenance complexity. That conflicts with
the product principles of being easy, intuitive, and pragmatic.

## Decision

A scenario contains an ordered list of 2–12 stages. Authors can add, duplicate,
rename, remove, and reorder stages. Each stage owns a pool of one or more pinned
question revisions.

At runtime, the engine processes stages sequentially in authored order and
selects exactly one question from each stage pool using the stored deterministic
seed. Stage order, selected questions, scenario content, and configuration are
snapshotted with the session.

The authoring model does not include conditional branches, hidden prerequisites,
loops, or decision-dependent question availability. Authors create another
stage when they need another decision point.

## Consequences

- Scenarios may have different lengths without changing the simulation engine.
- Progress, duration, question selection, reports, save/resume, and replay adapt
  to the authored stage count.
- The designer remains understandable to non-technical facilitators.
- Reordering a stage does not alter its pinned question pool.
- Duplicating a stage copies its pinned question references into a new stage.
- A stage cannot be removed if doing so would leave fewer than two stages.
- Conditional narrative paths remain explicitly deferred and would require a
  new ADR before implementation.
