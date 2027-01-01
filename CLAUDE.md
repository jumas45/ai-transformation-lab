# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

AI Transformation Lab is an executive decision-intelligence simulator for enterprise AI transformation. It is a single-page React app with no backend: all state (in-progress runs, completed-run history, custom questions, and scenario designs) lives in the browser's `localStorage`. The simulation core is pure, deterministic, and framework-independent.

## Working directory

The npm project root is the repository root, where `package.json` lives. Run all commands from there. Source code is in `src/`.

## Commands

```bash
npm install        # install dependencies
npm run dev        # Vite dev server
npm run build      # tsc -b (project references) then vite build → dist/
npm run lint       # type check only, no emit: both the app and node projects
npm run test       # vitest run (single pass)
npm run test:watch # vitest watch mode
npm run preview    # serve the production build
```

Run a single test file or filter by name:

```bash
npx vitest run src/test/engine.test.ts          # one file
npx vitest run -t "calculateOverallScore"        # tests matching a name
```

Release verification requires all three to pass: `npm run test`, `npm run lint`, `npm run build`.

Note: Vitest is configured with `fileParallelism: false` (tests run serially) and `jsdom`. Test setup is `src/test/setup.ts`.

## Architecture

The app is layered so the simulation logic has no React or storage dependencies. Understand these boundaries before changing behavior:

- **`src/engine.ts`** — the deterministic simulation core. Pure functions operate on an immutable `SimulationState`: `createSimulation` → `beginSimulation` → `submitDecision` → `continueSimulation`, plus `generateExecutiveReport`, `calculateOverallScore`, and `buildCounterfactual` (alternate-path replay). Metrics are the eight fields of `GameMetrics`; six are positive and two (`riskExposure`, `transformationDebt`) are negative and scored inverted. All metric changes flow through `applyEffects` and are clamped to 0–100. No randomness at runtime — variation comes only from a seed (see below). Do not import React or storage here.

- **Scenario content model (`src/scenario.ts`)** — types for `PlayableScenario` (stages, rounds, `roundVariants`, scoring weights, threshold guidance) and its `DecisionOption`s with immediate `effects` and `delayedEffects`. Also exports the hand-authored `siliconHorizonScenario` as the reference scenario.

- **Built-in scenarios (`src/scenario-packs.ts`)** — generates the industry and reusable "core" scenarios from compact `ScenarioPackDefinition`s via `createScenarioPack`, then `expandQuestionPools` adds seeded variants. `builtInScenarios` (industry + core) is the registry consumed by the app. `src/scenario-deadlines.ts` holds the real and movable dates, and the option to ask for a later one.

- **Authoring (`src/scenario-designer.ts`)** — pure logic for the versioned question library and scenario lifecycle (draft → published → inactive). Questions are published as **immutable revisions** keyed by `questionId` + `version`; scenarios pin exact question IDs and versions. `materializeScenarioDesign` turns a stored `ScenarioDesign` into a `PlayableScenario`; `selectPlayableScenarioDesigns` filters to playable ones.

- **Persistence (`src/local-storage-adapter.ts`)** — the only module that touches `localStorage`. All values are wrapped in a versioned `StoredEnvelope` (`STORAGE_VERSION`); keys are in `STORAGE_KEYS` and namespaced `atl.*.v1`. Reads fall back safely on version mismatch or parse error. In-progress runs are unbounded and ordered by `updatedAt` (ADR-0010, superseding the older two-slot model).

- **Routing (`src/routing.ts`)** — pure History-API route parsing/building (`parseAppRoute` / `pathForRoute`). Routes: `/`, `/continue[/:id]`, `/history[/:id]`, `/play/:id`, `/scenario-designer`, `/help`. Static hosting must serve `index.html` as the fallback for unknown paths.

- **UI (`src/App.tsx` and the `*.tsx` components)** — `App.tsx` is the top-level orchestrator holding all React state and wiring the engine, adapter, scenario registry, and router together. `ScenarioDesigner.tsx`, `HelpPage.tsx`, and `StatusNotice.tsx` are the other views. Keep game logic in the pure modules and use components for presentation and state wiring.

### Determinism and seeding

Question-pool variation is deterministic: `selectScenarioRoundIds` uses an FNV-style hash of the run `seed` + pool id (`stablePoolIndex`) to pick a variant per round. The same seed always yields the same run, which is what makes counterfactual replay (`buildCounterfactual`) and saved-run resume reliable. Preserve this — do not introduce runtime randomness into the engine.

## Conventions specific to this repo

- **TypeScript is strict**, with `noUnusedLocals` and `noUnusedParameters` on. `npm run lint` will fail on unused symbols — remove orphans your changes create.
- The engine clones state with `structuredClone` and treats `SimulationState` as immutable; return new state rather than mutating.
- Storage schema changes must respect the versioned envelope and provide a safe fallback, not throw.
- Transitional type aliases (e.g. `GameState = SimulationState`) exist only for backward-compatible saved sessions — don't build new code on them.

## Documentation you must maintain (see `AGENTS.md`)

- Keep `docs/BUILD.md` in sync when build/run/release steps change.
- Record every user-visible change under `## [Unreleased]` in `CHANGELOG.md`.
- For significant or hard-to-reverse decisions, add an ADR: copy `docs/adr/0000-template.md` to the next number, set `Status: Accepted`, and add a row to `docs/adr/README.md`. Supersede past ADRs rather than rewriting them. Skip ADRs for trivial changes.

## TDD is mandatory (see `AGENTS.md` for the full policy)

Follow red → green → refactor for every logic change. Write a failing test first, confirm it fails for the right reason, implement the minimum to pass, then refactor with the suite green. Named exceptions only: marked throwaway spikes, pure config/docs/formatting, trusted generated code, and emergency hotfixes (regression test added immediately after). When asked to add a feature, propose/show the test first and show the red result before implementing.
