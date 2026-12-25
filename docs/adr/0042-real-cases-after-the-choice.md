# ADR-0042: Real cases appear after the choice, with their sources

- Status: Accepted
- Date: 2026-12-25

## Context

Every company, person and number in the game is invented. Leaders reasonably ask
whether any of it happens. Real events answer that, but one shown beside a
question would hint at the answer, and a wrong claim about a named company is
worse than no case.

## Decision

`src/real-cases.ts` holds 15 events with a year, a lesson and at least one linked
source. A case appears only after a choice in Learning Mode. Assessment Mode holds
it for the report, which lists the cases a run passed in both modes.

A case is attached only where the facts are close. Most questions have none, and
no scenario shows the same case at two stages. Cases do not touch scoring,
options or prices. Allegations are written as allegations, and a company's
dispute is included where the source gives it.

Every linked page was read against its case before release. A page we could not
read is not linked, even when others quote it.

## Consequences

Cases go stale: rulings are appealed and links move. The app makes no network
calls, so nothing detects this. Reread the source before changing a claim, and
review the list when scenarios change.
