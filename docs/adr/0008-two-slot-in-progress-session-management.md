# ADR-0008: Two-Slot In-Progress Session Management

- Status: Superseded by ADR-0010
- Date: 2026-07-25

## Context

The first local persistence flow treated one opaque active session as the
resumable run and displayed completed history beside unrelated setup and
simulation content. Users could not easily distinguish unfinished work from
completed plays, choose among recent saves, or deliberately discard progress.

The MVP remains local-first, so an unbounded session manager would add clutter
and storage complexity without providing enterprise-grade retention.

## Decision

The localStorage adapter retains the two most recently updated in-progress
sessions. Saving the same session updates its existing slot rather than creating
a duplicate. A newly saved third session evicts the oldest in-progress entry.

The adapter merges the legacy `atl.activeSession.v1` record into the normalized
in-progress list so existing progress remains resumable. New saves continue to
write the latest record to that legacy key during the compatibility period.

Users access local runs through three explicit home destinations:

- **Start New** contains scenario selection and run configuration.
- **Continue** lists at most two in-progress runs with separate Continue and
  Discard actions.
- **Previous Plays** is a standalone archive of completed runs.

Discarding requires confirmation and removes only the selected in-progress
session. Completing a run removes its in-progress record and adds or updates its
completed archive record. Completed history is not shown in new-run setup or the
active simulation side rail.

## Consequences

- Unfinished work and completed history have clear, separate mental models.
- Users can keep two concurrent local runs without an unbounded management UI.
- Existing single-session saves migrate without a destructive storage rewrite.
- Discard is explicit and cannot remove completed history.
- A database-backed version may later replace the two-slot limit with
  organization-configurable retention, cross-device access, and audit controls.
