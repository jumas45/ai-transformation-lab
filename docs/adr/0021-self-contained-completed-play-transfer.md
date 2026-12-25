# ADR-0021: Self-contained JSON transfer for completed plays

- Status: Accepted
- Date: 2026-07-26

## Context

All state lives in one browser's `localStorage` (ADR-0002). A completed play is
therefore trapped on the device that produced it: clearing site data loses it,
and there is no way to hand a run to a colleague or to a coach for discussion.

The awkward part is that a run refers to content that may not exist elsewhere.
Its decisions point at question revisions and scenario designs that could be
locally authored (ADR-0005, ADR-0007), pinned to a specific version, later
deactivated, or never present on the receiving device at all. A file that
carried only decision ids would import as an unreadable list of identifiers.

Two shapes were available:

1. **Reference-based** — export the run plus its scenario design and pinned
   question revisions as separate records, and re-materialize them on import.
   This is how `importScenarioBlueprint` works for authoring (ADR-0013).
2. **Snapshot-based** — export the run alone, relying on the copy of the
   scenario the engine already embeds in it.

`SimulationState.scenarioSnapshot` is a full clone of the `PlayableScenario`
taken at `createSimulation`, and `App` already renders a finished run from that
snapshot rather than from the live registry. Everything needed to display the
run is therefore inside it already.

## Decision

Export a completed play as a **single JSON file** wrapped in an identified,
versioned envelope (`kind: "atl.completed-runs"`, `formatVersion`), containing
whole `CompletedRunRecord`s — the run, its embedded scenario snapshot, and any
saved AI reviews. No zip, and no companion question library.

Import validates the envelope and every run before writing anything, refusing a
file whose snapshot is not replayable or has lost its `scenarioSnapshot`. A run
whose id already exists is **replaced**, since the same id is the same run, but
its AI reviews are **merged by review id** so a local review the file predates
is never lost. Import is therefore idempotent.

The pure logic lives in `src/run-transfer.ts`, with no React and no storage
dependency; `local-storage-adapter` owns the write, and the components own the
file plumbing.

Both actions live on the Previous Plays screen: Export All and Import Play in
its header, and a per-play Export beside each play's Delete. Managing a saved
play is one job in one place, and the Scenario Designer stays about authoring.

## Consequences

- A run opens on any device, even one that never had the scenario, and even
  after the source scenario has been deactivated or its questions superseded.
  Counterfactual replay works on an imported run because the seed,
  `selectedRoundIds`, and option effects all travel with it.
- Files are large — roughly 50–100 KB per run, since the scenario is duplicated
  per run — and a bulk export repeats the same scenario once per run. This is
  accepted: these are hand-shared artefacts, not a sync protocol.
- An imported run is a frozen record, not a live link. Editing the scenario
  afterwards does not change what an exported play shows, which is the desired
  behavior for a play that has already been scored.
- `formatVersion` gates future changes: a file from a newer build is refused
  with an explanation instead of being partially read.
- Because an id collision replaces the local run, importing a colleague's file
  that shares an id would overwrite the local copy. Ids are generated per
  session (`session-<timestamp>-<random>`), so this only realistically happens
  when re-importing your own export.
