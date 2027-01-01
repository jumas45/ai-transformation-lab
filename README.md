# AI Transformation Lab

[![Live demo](https://img.shields.io/badge/demo-live-1c5b43)](https://ai-transformation-lab.jumas.workers.dev/)
[![Tests](https://github.com/jumas45/ai-transformation-lab/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/jumas45/ai-transformation-lab/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**An executive decision simulator for enterprise AI transformation.**
*Practice the decisions before the stakes are real.*

AI Transformation Lab puts you in charge of an organization's AI transformation.
You lead it through five to seven stages: set the mandate, build the foundation,
bring the workforce along, govern scale and defend the next investment. Every
decision has immediate effects and delayed ones. At the end you get a board-ready
report, and you can replay any decision to see exactly what would have changed.

**[Play it now](https://ai-transformation-lab.jumas.workers.dev/)**

It runs entirely in the browser. There's no backend and no account, and no data
leaves the device unless you export it or copy it out.

![Home: choose and configure a scenario](docs/screenshots/01-home.png)

---

## Contents

- [Why it exists](#why-it-exists)
- [Features at a glance](#features-at-a-glance)
- [A tour of the app](#a-tour-of-the-app)
- [Built-in scenarios](#built-in-scenarios)
- [How the simulation works](#how-the-simulation-works)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Architecture](#architecture)
- [Data and privacy](#data-and-privacy)
- [Quality and testing](#quality-and-testing)
- [Deployment](#deployment)
- [Scope and roadmap](#scope-and-roadmap)
- [Similar projects](#similar-projects)
- [Feedback and contributing](#feedback-and-contributing)
- [Documentation](#documentation)

---

## Why it exists

An AI program can have a good model and still go wrong because the moves happened
in the wrong order. A company can scale before governance can absorb it, build a
platform nobody is ready to use, or cut costs in a way that burns the workforce
trust the next phase depends on.

Leaders usually get one chance at these calls, with real budget, and the
feedback arrives quarters later. A framework shows what good looks like at the
end. It doesn't show what a decision costs **now**, what it returns **later**,
or why the same move is right for one organization and reckless for another.

AI Transformation Lab gives you a place to make those decisions, live with the
consequences and ask "what if I'd chosen differently?" without risking a real
program.

## Features at a glance

| | |
|---|---|
| **15 scenarios** | Ten industries and five cross-industry challenges, each with its own starting position and board scorecard |
| **Eight dimensions** | Value, momentum, workforce trust, risk exposure, governance, resilience, leadership alignment and transformation debt |
| **Delayed consequences** | Every option has a second-order effect that lands in a later stage |
| **Executives who remember** | Five invented executives react to each choice and bring up earlier ones in later stages |
| **Dates to question** | Some deadlines are real and some were picked for convenience. The evidence says which. In 14 of the 15 scenarios you can also ask to move the date, and live with the answer. Agents in Production has no dated questions |
| **Real cases** | 15 sourced events, shown after a choice in Learning Mode and listed in the report. Most questions have none |
| **Explainable scoring** | Every metric change traces back to a specific decision, delayed effect or stated rule |
| **Controlled comparison** | Change one past decision and recalculate the run, with everything else held constant |
| **Two modes** | Learning Mode coaches you as you go. Assessment Mode withholds guidance until the final report. |
| **Calibrated thresholds** | Pass marks are derived from scores that are actually reachable, verified by playing every possible path |
| **Executive report** | Readiness chart, goal attainment, scorecard, and a 30/60/90-day plan built from the goals you missed |
| **AI review handoff** | Packages a completed run into a prompt for Claude, ChatGPT or Gemini, and stores the reply with the run |
| **Scenario Designer** | Write your own scenarios with versioned, immutable questions and draft, published and inactive states |
| **Save, resume and history** | Runs save on the device after every decision. Keep any number in progress, archive completed ones, and export or import plays as JSON |
| **Private by design** | Local-first storage with no network calls. The production build ships a strict Content Security Policy. |

## A tour of the app

**Decide.** Each stage gives you a situation, evidence to open and at least three
options, each with a cost and a trade-off.

![A decision stage with evidence, options and rationale](docs/screenshots/04-decision.png)

**See the consequences.** Executives react, the scores move and some effects
arrive in later stages.

![Consequence screen in Learning Mode](docs/screenshots/05-consequence.png)

**Replay one decision.** Change a single choice and compare the result with
everything else held constant.

![Controlled comparison of an alternate decision](docs/screenshots/07-counterfactual.png)

<details>
<summary><strong>Full walkthrough: all ten steps with screenshots</strong></summary>

### 1. Choose a scenario and configure your run

Pick a scenario, then choose an experience mode and a threshold preset
(**Balanced**, **Growth** or **Resilience**). You can fine-tune the four
success criteria. Each one shows a recommended range for that scenario, and you
get a warning (not a block) if you go outside it. You confirm the setup
before the launch button unlocks.

![Run setup with thresholds and scenario guidance](docs/screenshots/02-setup.png)

### 2. Read the briefing

Each run opens with a confidential briefing: the mandate, the investment
envelope, the number of stages and the constraints you're working under. The
side panel shows the organization's starting position on all eight dimensions.

![Executive briefing](docs/screenshots/03-briefing.png)

### 3. Make decisions

Each stage presents a decision from a named stakeholder, with a strategic
tension, evidence you can expand, and at least three credible options, each with
a cost and a trade-off. Some questions carry a date, and those have a fourth
option: go back to whoever set it and ask for more time. You record a rationale
for every decision. In Learning Mode, a coach's lens appears before you choose.

![A decision stage with evidence, options and rationale](docs/screenshots/04-decision.png)

### 4. See the consequences

After you submit, the executives most pleased and most troubled speak up, and you
see exactly what changed.
Learning Mode adds coaching tied to an enterprise framework. Delayed effects
from earlier decisions land in later stages.

![Consequence screen in Learning Mode](docs/screenshots/05-consequence.png)

If you asked to move a date, the answer comes first. A date picked for
convenience moves. A real one does not, and asking has cost you days and goodwill.

![The answer after asking to move a date](docs/screenshots/18-date-answer.png)

Some choices are followed by a real event that sits close to the question, with a
link to its source.

![A real case shown after a choice](docs/screenshots/17-real-case.png)

In **Assessment Mode**, the coaching is held back until the final report, so the
same scenario can be used to evaluate judgment rather than teach it.

![Consequence screen in Assessment Mode](docs/screenshots/09-assessment-consequence.png)

### 5. Get the executive report

The final report shows whether you met each configured goal and charts your
readiness stage by stage, marking where an earlier choice caught up with you.
The scorecard draws all eight dimensions over the run. Strengths, watch-outs,
the 30/60/90-day plan and the reflection questions come from your own run: the
goals you missed, the choice behind each result and the one change that would
have helped most. **Print / Save PDF** exports it.

![Board-ready executive report](docs/screenshots/06-report.png)

### 6. Compare one decision

Pick any past decision and an alternative. The engine replays the run with that
one change, using the same questions and every other decision held constant. It
recalculates immediate, delayed and interaction effects, shows the difference on
every dimension and draws the replay as a second line on the readiness chart.

![Controlled comparison of an alternate decision](docs/screenshots/07-counterfactual.png)

### 7. Ask an AI for a deeper review

The **AI review** tab packages the run into a single prompt: every question,
your choices and rationales, and what each option you *didn't* pick would have
done. Paste it into Claude, ChatGPT or Gemini, then paste the answer back to
keep it with the run. Nothing leaves the device unless you paste it somewhere
yourself.

![AI review handoff](docs/screenshots/08-ai-review.png)

### 8. Resume and review

**Continue** lists every saved in-progress run, newest first. **Previous Plays**
archives completed runs. You can review, export or delete each one, or import
plays exported from another browser.

![In-progress runs](docs/screenshots/10-continue.png)

![Previous Plays archive](docs/screenshots/11-previous-plays.png)

### 9. Write your own scenarios

The **Scenario Designer** is a full authoring workspace. Start from any built-in
scenario or from a blank canvas.

![Choose a scenario to work on](docs/screenshots/12-designer-picker.png)

The question library groups every published question by stage. Published
questions are immutable. You change one by cloning it or creating a new
version, and scenarios adopt new versions only when you explicitly upgrade them.

![Question library](docs/screenshots/13-designer-library.png)

The scenario builder sets the organization's mandate, constraints, investment
envelope, recommended thresholds, starting metrics and scoring weights. It also
holds an ordered list of 2–15 stages, each with its own question pool. A
quality check holds authored scenarios to the same bar as the built-in ones, and
AI-drafted scenarios can be imported through the same check.

![Scenario builder](docs/screenshots/14-designer-builder.png)

### 10. Understand the rules

**How simulation works** explains the flow, the scoring formula and the
authoring model in plain language, so a result never comes from a black box.

![How the simulation works](docs/screenshots/15-help.png)

The layout adapts to phone-width screens:

<img src="docs/screenshots/16-mobile-home.png" alt="Mobile layout" width="320">

</details>

## Built-in scenarios

| Scenario | Context | Stages |
|---|---|---:|
| Silicon Horizon *(hand-authored)* | Semiconductor manufacturing | 5 |
| The Billable Hour *(hand-authored)* | Professional services | 6 |
| Cloud Velocity | SaaS | 6 |
| Trust at Scale | Financial services | 5 |
| Care, Capacity, and Confidence | Healthcare | 5 |
| Intelligent Operations | Manufacturing | 5 |
| Public Value, Responsible AI | Government | 6 |
| Margin and Momentum | Retail | 5 |
| Grid Intelligence | Energy | 5 |
| Runway to Responsible Scale | Startup | 5 |
| Shadow AI Crisis | Cross-industry | 5 |
| Cost-Cutting Mandate | Cross-industry | 5 |
| Innovation First | Cross-industry | 5 |
| Legacy Transformation | Cross-industry | 7 |
| Agents in Production *(hand-authored)* | Cross-industry | 5 |

Three scenarios are hand-authored, with individually written consequences. The
other twelve are generated from a shared content contract. Each organization
declares its own **starting position** (a bank opens with mature governance and
little delivery speed, a startup with the reverse) and its own **scorecard** (a
bank's board counts governance and exposure, a retailer's counts value and
momentum). The same move is therefore a different decision in each. See
[`docs/SCENARIO_PACKS.md`](docs/SCENARIO_PACKS.md).

## How the simulation works

1. **Seed.** A new run gets a seed. The seed picks one question from each
   stage's pool, so runs vary but any run can be reproduced exactly.
2. **Decide.** You review the evidence, choose an option and record your
   rationale.
3. **Immediate effects.** The option's effects apply to the eight metrics and
   the budget. An option you can no longer afford closes. The engine scales
   what a decision costs by the foundation already built.
4. **Delayed effects.** Scheduled consequences land in later stages. Five
   cross-dimension interaction rules apply on top.
5. **Score.** The six positive metrics and the two negative ones (risk exposure
   and transformation debt, scored inverted) combine through the scenario's
   scoring weights into a readiness score from 0 to 100. That score is then
   compared against the four configured goals.

All metrics are clamped to 0–100, and values are labeled as simulated. There's
no randomness at runtime. Given the same seed, decisions and configuration, the
engine always produces the same trajectory. That's what makes save and resume,
history review and the controlled comparison exact.

**Two things the model is built to teach:**
- *No fixed strategy wins.* "Always play it safe" and "always go fast" both lose
  to a path that reads the situation.
- *The fast move pays later.* "Scale fast" is rarely the best *immediate* choice,
  but it appears in the best overall path of every scenario measured. Where it
  belongs depends on what the organization has already built.

## Getting started

**Requirements:** Node.js 20.19 or later (required by Vite 7) and npm.

```bash
git clone https://github.com/jumas45/ai-transformation-lab.git
cd ai-transformation-lab
npm install        # install dependencies
npm run dev        # start the dev server at http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Type-checks (`tsc -b`) and builds to `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run test` | Runs the Vitest suite once |
| `npm run test:watch` | Runs Vitest in watch mode |
| `npm run lint` | Type-checks the app and node projects without emitting |

Run a single test file or filter by name:

```bash
npx vitest run src/test/engine.test.ts
npx vitest run -t "calculateOverallScore"
```

Release verification requires all three to pass: `npm run test`,
`npm run lint` and `npm run build`. See [`docs/BUILD.md`](docs/BUILD.md).

## Project structure

```text
.
├── index.html
├── public/                        # Favicon, link preview image and robots.txt
├── src/
│   ├── engine.ts                  # Deterministic simulation core (pure, no React/storage)
│   ├── executives.ts              # Five executives, their support and their reactions (pure)
│   ├── ExecutiveViews.tsx         # Executive panel, reactions, memory notes and closing verdicts
│   ├── choice-memory.ts           # Applies what earlier choices changed (pure)
│   ├── real-cases.ts              # Real events, their sources and the questions they sit beside
│   ├── RealCaseViews.tsx          # The case note and the report list
│   ├── scenario-memory.ts         # Memory lines and marks for 14 scenarios
│   ├── run-insights.ts            # Trajectory, turning point and plan from a finished run (pure)
│   ├── ReportChart.tsx            # Readiness chart, scorecard lines and table view
│   ├── scenario.ts                # Scenario content model + Silicon Horizon
│   ├── scenario-billable-hour.ts  # Second hand-authored scenario
│   ├── scenario-agentic.ts        # Third hand-authored scenario
│   ├── scenario-packs.ts          # Generated industry + core scenarios
│   ├── scenario-deadlines.ts      # Real and movable dates, and the replies to asking
│   ├── scenario-designer.ts       # Versioned question library and scenario lifecycle
│   ├── scenario-blueprint.ts      # AI-assisted scenario import
│   ├── scenario-quality.ts        # Executable content quality bar
│   ├── scenario-rules.ts          # Plays a scenario with eight shortcuts and reports what wins too often
│   ├── local-storage-adapter.ts   # The only module that touches localStorage
│   ├── routing.ts                 # History API route parsing/building
│   ├── run-transfer.ts            # JSON export/import of completed plays
│   ├── ai-review.ts               # AI review prompt builder
│   ├── App.tsx                    # Top-level orchestrator and play views
│   ├── ScenarioDesigner.tsx       # Authoring workspace
│   ├── HelpPage.tsx               # "How simulation works"
│   └── test/                      # Vitest + Testing Library suites
├── tools/                         # Content analysis scripts (not part of the build)
└── docs/
    ├── adr/                       # Architecture Decision Records
    ├── screenshots/               # Images used in this README
    └── *.md                       # MVP scope, build guide, scenario docs
```

## Architecture

The simulation logic is kept separate from the UI and from storage:

```text
                UI: App.tsx · ScenarioDesigner.tsx · HelpPage.tsx
                                   │
       ┌───────────────────┬───────┴───────────┬───────────────────┐
       ▼                   ▼                   ▼                   ▼
   engine.ts         scenario registry   local-storage-       routing.ts
 (pure, seeded)      (packs, designer)     adapter.ts        (History API)
```

- **Engine.** Pure functions on an immutable `SimulationState`:
  `createSimulation` → `beginSimulation` → `submitDecision` →
  `continueSimulation`, plus `generateExecutiveReport`,
  `calculateOverallScore` and `buildCounterfactual`. State is cloned with
  `structuredClone`, and all metric changes flow through `applyEffects`.
- **Content.** `PlayableScenario` defines stages, question pools, options with
  immediate and delayed effects, scoring weights, starting metrics and
  threshold guidance.
- **Authoring.** Questions are published as immutable revisions keyed by
  `questionId` + `version`. Scenarios pin exact versions, so borrowed questions
  never change underneath the scenario that uses them.
- **Persistence.** Every stored value is wrapped in a versioned envelope under
  `atl.*.v1` keys. A version mismatch or parse error falls back safely instead
  of throwing.

**Stack:** React 19, TypeScript (strict), Vite 7, Tailwind CSS, Vitest,
React Testing Library and jsdom.

Significant decisions are recorded as ADRs in [`docs/adr/`](docs/adr/README.md).
They cover everything from deterministic seeding to how
thresholds are calibrated.

## Data and privacy

- No account, no backend and no network calls. The production build's Content
  Security Policy blocks outbound requests.
- Runs, history, custom questions and scenario designs are stored in the
  browser's `localStorage`.
- Data stays in one browser profile. It doesn't sync across devices, and
  clearing site data deletes it. Use **Export** in Previous Plays to back up
  completed runs.
- The AI review feature only builds a prompt. Nothing is sent unless you paste
  it into an assistant yourself.

## Quality and testing

- **An automated test suite** covers the engine, the storage adapter, routing,
  scenario authoring, run transfer and the UI.
- **Calibration is tested.** Thresholds and outcome bands are derived from
  reachable scores (ADR-0026, ADR-0032). Tests check that best play meets every
  goal under the calibrated preset, and that weak play fails the workforce goal.
- **Content quality is tested.** `assessScenarioQuality` defines what makes a
  scenario worth playing, and a test asserts that every built-in scenario
  passes it. Imported and authored scenarios are held to the same bar.
- **Shortcuts are tested.** `assessScenarioRules` plays a scenario with eight
  habits, such as always picking the fast option, and flags any that win too
  often (ADR-0044).
- **Content analysis tools** in `tools/` measure whether any single strategy
  dominates a scenario and what each preset calibrates to:

  ```bash
  npx vite-node tools/decision-structure.mts
  npx vite-node tools/calibration-report.mts
  npx vite-node tools/draft-report.mts path/to/draft.json   # a draft from an AI
  ```

- **GitHub runs the type check, tests and build** on every pull request and every
  push to `main`.
- The project follows **test-driven development**: red, then green, then
  refactor. See [`AGENTS.md`](AGENTS.md).

## Deployment

`npm run build` produces a static site in `dist/` that you can deploy to any
static host. Two requirements:

- **SPA fallback.** The app uses History API routes (`/continue`, `/history/:id`,
  `/play/:id`, `/scenario-designer`, `/help`). The host must serve `index.html`
  for unknown paths.
- **Security headers.** The CSP ships as a meta tag. If your host supports it,
  also send `Content-Security-Policy: frame-ancestors 'none'` and
  `X-Content-Type-Options: nosniff` as HTTP headers.

## Scope and roadmap

This is a complete single-user, local-first MVP. These items are deliberately
deferred, because each one needs a backend:

- Authentication, SSO, tenancy and role-based access
- A live facilitator console and multiplayer role play
- Branching scenarios, where decisions choose which questions come next. Earlier
  choices already change what later options do
- Generating scenarios from uploaded organization documents
- Cohort analytics and benchmarking
- Server-side PDF generation and cross-device sync

One review is still open: no outside executive has checked the scenario scoring.
The balance is tested with scripts only.

See [`docs/MVP.md`](docs/MVP.md) for the full scope.

## Similar projects

[AI Transformation Simulator](https://github.com/makoydev/ai-transformation-simulator)
by makoydev is also open source. You spend eight quarters as head of AI at a
long-established company, choosing use cases and running pilots. Try it if you
want to manage a portfolio. This project is for rehearsing single executive
decisions, in the built-in scenarios or one you write yourself.

## Feedback and contributing

- **Found a bug, or have a scenario idea?**
  [Open an issue](https://github.com/jumas45/ai-transformation-lab/issues). For a
  bug, include the scenario, the stage and what you expected to happen.
- **Want to change the code?** Open an issue first so we can agree on the approach.
  [`AGENTS.md`](AGENTS.md) has the working rules, including tests before code.
- **Lead teams or AI programs?** Comments on whether the decisions and scores feel
  realistic are especially useful, because no outside executive has reviewed them.

Issues are public, so please leave out confidential company details.

## Documentation

| Document | Contents |
|---|---|
| [`docs/MVP.md`](docs/MVP.md) | Implemented product scope and boundaries |
| [`docs/BUILD.md`](docs/BUILD.md) | Development, release checks and hosting |
| [`docs/SCENARIO_PACKS.md`](docs/SCENARIO_PACKS.md) | Built-in scenarios and the content contract |
| [`docs/SCENARIO_DESIGNER.md`](docs/SCENARIO_DESIGNER.md) | Authoring and versioning workflow |
| [`docs/adr/`](docs/adr/README.md) | Architecture Decision Records |
| [`tools/README.md`](tools/README.md) | How to read the content analysis output |
| [`CHANGELOG.md`](CHANGELOG.md) | Release history |

## License

[MIT](LICENSE)

---

*All scores are simulated decision-support outputs, not forecasts or universal
benchmarks.*
