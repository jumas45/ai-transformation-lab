# ADR-0009: History API routing and navigation guards

- Status: Accepted
- Date: 2026-07-25

## Context

The MVP originally changed views entirely in React state, so the browser URL
remained `/` while users moved between setup, saved runs, history, the scenario
designer, and simulation details. Detail views also returned only to the home
page, and leaving an unsaved run or authoring draft could silently discard work.

Meaningful URLs and predictable back behavior are important for an intuitive
single-page application. Adding a routing dependency solely for this small
route set would increase the MVP dependency surface and migration work without
adding required behavior.

## Decision

Use the browser History API behind a small typed routing module. The supported
routes are:

- `/` for Start New
- `/continue` for in-progress runs
- `/continue/:sessionId` for a resumable run
- `/history` for completed plays
- `/history/:sessionId` for a completed report
- `/play/:sessionId` for a newly launched local run
- `/scenario-designer` for scenario and question authoring

The application owns route parsing, path generation, contextual parent routes,
`popstate` handling, and deep-link restoration for persisted Continue and
History records. New, unsaved `/play/:sessionId` runs are intentionally not
recoverable after a refresh.

Before route changes, browser back/forward navigation, or page unload, the
application detects unsaved simulation or authoring changes and asks the user
to confirm that they want to discard them. Detail pages show a contextual back
action that returns to Start New, In-progress Runs, or Previous Plays according
to the route source.

## Consequences

- URLs now communicate the active section and persisted detail record.
- Continue and History deep links can be restored from local storage.
- Users receive consistent protection against accidental loss of unsaved work.
- The MVP avoids a new routing dependency and can adopt a full router later
  behind the same route contract if route complexity grows.
- Static hosting must redirect unknown application paths to `index.html`.
- Browser-native confirmation dialogs are used for MVP navigation guards; a
  custom accessible confirmation dialog can replace them later.
