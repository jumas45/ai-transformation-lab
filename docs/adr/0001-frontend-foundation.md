# ADR-0001: Frontend foundation uses Vite, React, TypeScript, Tailwind, and Vitest

- Status: Accepted
- Date: 2026-07-25

## Context

The project needs a lightweight frontend foundation that supports fast iteration, deterministic testing, and a clean path into the simulation-first MVP. The repository is starting from an almost empty folder, so the first framework choice will shape build speed, test setup, and developer ergonomics for the rest of implementation.

## Decision

Use:

- Vite for the app scaffold and local development server
- React with TypeScript for the UI layer
- Tailwind CSS for styling
- Vitest with Testing Library for tests
- Zustand as the likely thin app-state layer where UI state needs a store outside pure simulation functions

The simulation engine itself should remain framework-agnostic and testable as pure TypeScript modules.

## Consequences

Benefits:

- Fast bootstrap and dev feedback loop
- Simple testing setup for TDD
- Easy separation between UI and pure engine code
- Flexible enough for the MVP without backend complexity

Tradeoffs:

- If the product later needs a more opinionated full-stack framework, migration effort may be required
- Some enterprise backend assumptions from older architecture docs are intentionally deferred for the MVP
