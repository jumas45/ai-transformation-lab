# ADR-0010: Unbounded Local Run Management

- Status: Accepted
- Date: 2026-07-25

## Context

ADR-0008 limited the home page to two recent in-progress runs to avoid mixing
session management with scenario setup. Continue and Previous Plays now have
dedicated views, so hiding older device-local records is surprising and makes
saved work difficult to manage.

## Decision

The localStorage adapter retains and returns every in-progress and completed
run stored in the current browser profile, ordered by most recent update.
Continue and Previous Plays display the full corresponding list.

Users may discard an in-progress run or permanently delete a completed run.
Both actions require confirmation and affect only the selected record. Deleting
a completed run does not delete its scenario or questions.

## Consequences

- All locally saved work is visible in its dedicated management view.
- Storage remains browser-local and subject to browser quota and site-data
  clearing.
- Large histories may later need search, filtering, pagination, or an
  organization retention policy.
- ADR-0008 is superseded; its separation of Start New, Continue, and Previous
  Plays remains, but its two-run retention limit does not.
