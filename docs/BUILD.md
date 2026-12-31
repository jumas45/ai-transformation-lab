# Build Guide

## Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Vitest
- React Testing Library

## Local development

1. Install dependencies:

```bash
npm install
```

2. Start the dev server:

```bash
npm run dev
```

3. Run the test suite:

```bash
npm run test
```

4. Run the type check:

```bash
npm run lint
```

5. Create a production build:

```bash
npm run build
```

6. Preview the production build locally:

```bash
npm run preview
```

## Browser data

The MVP stores in-progress runs and completed-run history in the current
browser's `localStorage`. It also stores custom question revisions and scenario
designs.

- Saving progress retains all in-progress runs, ordered by most recent update.
- Legacy single active-session data is automatically included in the
  in-progress list.
- Completing a run moves it into completed-run history and removes it from
  in-progress storage. Completed plays can be permanently deleted with
  confirmation.
- Discarding an in-progress run requires confirmation and does not affect
  completed history.
- Browser data does not synchronize across devices or browsers.
- Clearing site data removes saved progress and history.
- Published questions are stored as immutable revisions. Scenarios reference
  exact question IDs and versions.
- Legacy custom scenarios are loaded as published version 1. New custom
  scenarios use draft, published, and inactive lifecycle states.
- Deleting a draft removes one scenario revision; permanently deleting an
  inactive scenario removes its revision lineage without deleting questions or
  completed runs.

Storage keys are versioned and defined in `src/local-storage-adapter.ts`.
See ADR-0010 for in-progress retention and archive management.
See `docs/SCENARIO_DESIGNER.md` for the authoring and versioning workflow.
See `docs/SCENARIO_PACKS.md` for the built-in scenario registry and content
contract.

## Content analysis tools

`tools/` holds three scripts that measure whether the content in a scenario is
worth playing — whether any single strategy dominates it, and what each preset
calibrates to. They are deliberately outside `src/`, so `tsc`
does not check them. `src/test/tools.test.ts` runs each one on a single scenario.

```bash
npx vite-node tools/decision-structure.mts
npx vite-node tools/calibration-report.mts
npx vite-node tools/draft-report.mts path/to/draft.json
```

Run them after changing scenario content, effect sizes, or the engine rules that
value a decision. See `tools/README.md` for what to read in the output, and
ADR-0028 and ADR-0029 for why they exist.

## Report export

The final executive report uses the browser print dialog. Select
**Print / Save PDF**, then choose the browser's PDF destination.

## Release verification

Before packaging or deployment, all three commands must succeed:

```bash
npm run test
npm run lint
npm run build
```

The generated static application is written to `dist/`.

GitHub runs the same three checks on every pull request and every push to `main`
(`.github/workflows/tests.yml`).

## Static hosting

The application uses browser History API routes such as `/continue`,
`/history/:sessionId`, and `/scenario-designer`. Production hosting must serve
`index.html` as the fallback for unknown paths so direct links and browser
refreshes load the SPA correctly.

The live site runs on Cloudflare Workers. Cloudflare builds and deploys it from
this repository on every push to `main`.

`wrangler.jsonc` holds the settings, including the `index.html` fallback. A push
to any other branch publishes a separate test copy at its own address and leaves
the live site alone. Test copies are public, like the repository.

### Content Security Policy

`npm run build` injects a `Content-Security-Policy` meta tag into `dist/index.html`
(ADR-0023 covers the prompt boundary; the policy itself is defined in
`vite.config.ts`). It restricts the page to its own bundle and allows no network
calls, which matches an app that makes none. The dev server does not get the tag,
because Vite and React Refresh rely on inline scripts and a websocket that the
policy blocks — so verify policy changes against `npm run preview`, not `npm run dev`.

Two directives cannot be delivered from a meta tag and should be sent as real
HTTP headers by the host if it supports them:

- `Content-Security-Policy: frame-ancestors 'none'` — stops the page being framed.
- `X-Content-Type-Options: nosniff`

If a future change adds a font, image host, or any outbound request, update
`CONTENT_SECURITY_POLICY` in `vite.config.ts` or the browser will block it.
