# Content analysis tools

Three scripts that measure whether the content in a scenario is worth playing.
They live outside `src/`, so `tsc` does not check them.
`src/test/tools.test.ts` runs each one on a single scenario or draft so an engine change
cannot break them unnoticed. Run them by hand when you change scenario content,
effect sizes, budgets or the engine rules that value a decision.

The first two cover the built-in scenarios. The third measures a scenario from a
JSON file, before you import it. All three only play options the player can still afford (ADR-0043).

```bash
npx vite-node tools/decision-structure.mts          # every built-in scenario
npx vite-node tools/decision-structure.mts legacy-transformation
npx vite-node tools/calibration-report.mts
npx vite-node tools/draft-report.mts path/to/draft.json
```

## What each one answers

**`decision-structure.mts`** — is there a real decision here, or a right answer?
For each scenario it plays every fixed one-archetype strategy, the sequenced
build-then-scale strategies, and every possible path.

Read it for:

- `sequenced best` beating every `fixed` score. If a single archetype played
  every round wins, the scenario has a dominant strategy and nothing to teach.
- `scale worth` — what one scale decision is worth at each round, against the
  same run with a bounded commitment in its place. Look for a mix of positive and
  negative rounds. Do not expect a fixed order: a real deadline makes the fast
  option right in whichever round it lands, and a movable one makes it wrong
  (ADR-0040). All negative means the fast option is never correct. All positive
  means the foundation never mattered.
- `best path` — the highest-scoring sequence, as archetype initials (`f`, `b`,
  `s`). A path of one repeated letter is the warning sign.
- One seed is played, so these are one draw of questions. Pass rates over many
  draws come from `src/test/decision-margin.test.ts`.
- the `distinct decisions` line at the end — how many genuinely different option
  effect vectors the whole registry contains. A large question count over a small
  number here means one decision asked repeatedly (defect 8, fixed in ADR-0030).

**`calibration-report.mts`** — can a player win, and does losing look different?
For each scenario it reports the reachable score and workforce-trust ranges, the
thresholds each preset derives from them, and the goals met by the genuinely
best and worst runs (searched exhaustively, not greedily).

Read it for: `best` meeting 4/4 goals and landing in the top outcome band, and
`worst` landing in the bottom one. A `missed` entry on the best run means a goal
has been calibrated out of reach.

**`draft-report.mts`** — is a draft from Gemini, ChatGPT or Claude any good?
It prints whether the JSON imports, every warning the app would show, how far the
favored option leads each of the others, and how often each shortcut wins over
100 games. Run it on drafts from the same description to compare assistants, or
to compare one version of the prompt with the next.

Read it for:

- `leads of 10 to 20` close to all of them. That is what the prompt asks for. A
  much bigger lead makes the right answer obvious, and the app does not warn
  about it.
- `options that win nothing clearly` close to zero. Such an option is not at
  least 4 better than the favored one on any metric, so there is little reason to
  pick it.
- every shortcut at or below 50%.

`src/test/fixtures/bramwell-ai-draft.json` is a real draft to try it on.

## Why these are kept

The first two grew out of a content analysis in July 2026, which found a dominant strategy
in all thirteen scenarios of the time and thresholds no player could reach. The
static check in `src/scenario-quality.ts` catches the mechanical version of those faults — an option that can never be
right, a metric nothing moves — and runs on every import. So does
`src/scenario-rules.ts`, which plays the scenario with eight shortcuts and says
which ones win too often (ADR-0044). The first two scripts go further: they search every
path and show where in a run the fast option pays.

Reach for them when the tests pass but a built-in scenario still feels flat.
