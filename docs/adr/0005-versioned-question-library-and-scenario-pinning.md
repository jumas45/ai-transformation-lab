# ADR-0005: Versioned Question Library and Scenario Pinning

- Status: Accepted
- Date: 2026-07-25

## Context

Scenario authors need to create and reuse questions without allowing a later
edit to silently change every scenario that already uses that question. The MVP
also remains local-first, so the authoring model must work without accounts,
server-side publishing, or a database.

## Decision

Store questions as immutable published revisions identified by
`questionId + version`. Draft revisions may be edited in place. A published
revision can be changed in either of two explicit ways:

- **Clone** creates a new question identity at version 1. Changes to the clone
  cannot affect scenarios using the source question.
- **New version** preserves the question identity and creates the next draft
  revision. Existing scenarios remain pinned to their current revision.

Scenario designs store references to exact question revisions. An author must
open the scenario's question pool, select the desired revision, and save before
the scenario changes. Question revisions and scenario designs are persisted
through the versioned local-storage adapter.

## Consequences

- Existing scenarios and saved runs are protected from surprise content changes.
- Authors can maintain a shared lineage or create an independent variation.
- Multiple revisions remain visible in the library and consume additional local
  browser storage.
- There is no multi-user approval workflow, conflict resolution, or cross-device
  synchronization in the MVP.
- A future database adapter must preserve immutable revision identifiers and
  exact scenario references.
