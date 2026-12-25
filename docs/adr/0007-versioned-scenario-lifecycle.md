# ADR-0007: Versioned Scenario Lifecycle

- Status: Accepted
- Date: 2026-07-25

## Context

Custom scenarios were previously saved directly as playable configurations.
That made experimentation convenient, but it also allowed an author to change a
scenario that participants could already launch. The product needs a
non-technical workflow for preparing changes, retiring scenarios without losing
them, cloning a complete scenario, and deliberately deleting scenarios.

Questions are reusable, versioned content. Completed runs contain immutable
scenario snapshots. Cascading either of those records when a scenario is
removed would create surprising data loss and break the product principles of
being easy, intuitive, and pragmatic.

## Decision

Every custom scenario belongs to a stable `scenarioId` lineage and contains a
unique revision `id`, integer `version`, and one lifecycle status:

- `draft`: editable and hidden from the simulator launcher
- `published`: playable and immutable
- `inactive`: retained locally but hidden from the launcher

Publishing validates the complete scenario. Editing a published scenario creates
the next draft version in the same lineage. While that draft is being prepared,
the newest published version remains playable. Publishing the draft replaces the
older published revision in the launcher.

Cloning any scenario creates a new lineage at version 1 in draft status. Its
stage structure, configuration, and pinned question references are copied, but
the question revisions remain shared immutable references.

A published scenario must be made inactive before permanent deletion. Draft
deletion removes only the selected draft revision. Permanent deletion of an
inactive scenario removes every locally stored revision in its lineage. Both
operations require confirmation.

Scenario deletion never deletes question revisions or completed-run history.
Inactive scenarios continue to count as question references until their lineage
is permanently deleted. Built-in scenarios remain immutable and cannot be
deactivated or deleted.

Legacy custom scenario records without lifecycle metadata are normalized at
read time as published version 1 so existing user content remains playable.

## Consequences

- Authors can safely prepare incomplete or revised scenarios without exposing
  them to participants.
- Published scenarios remain stable while a newer draft is developed.
- Retiring a scenario is reversible until the author explicitly confirms
  permanent deletion.
- Shared questions and historical run evidence are protected from cascade
  deletion.
- The localStorage adapter now owns lightweight backward-compatible
  normalization and both revision-level and lineage-level deletion operations.
- Organization-wide approvals, collaborative publishing, audit retention, and
  server-enforced concurrency remain deferred until a database-backed adapter
  and identity model are introduced.
