# ADR-0031: Authored scenarios declare their own organization

- Status: Accepted
- Date: 2026-07-28

## Context

ADR-0030 gave each generated pack its own starting posture and its own
scorecard, and showed that both change answers rather than presentation: the
best round to scale moves from round 1 to round 4 depending on what the
organization already has, and a board that counts governance rather than
momentum makes a different sequence correct.

Only the built-in packs could use either lever. `ScenarioBlueprint` — the
LLM-facing authoring schema — had a `scoringWeights` field but no starting
metrics, and neither did the stored `ScenarioDesign`. `materializeScenarioDesign`
spread the base scenario, so every authored and every AI-imported scenario
played from whichever built-in it happened to be parented to, however
differently it was narrated. The defect ADR-0030 removed from the twelve packs
was still present everywhere else, and it was recorded as defect 13.

The generation prompt made this worse rather than merely leaving it alone. It
described `scoringWeights` as optional and told the model *"omit them to accept
sensible defaults"*, and the worked example the prompt tells the model to
imitate shipped `DEFAULT_SCORING_WEIGHTS` — a healthcare scenario judged on the
platform's flat scorecard. The one lever authored content already had was being
actively discouraged.

## Decision

An authored scenario states the organization it is about, and the prompt
requires both halves of that statement.

- `ScenarioBlueprint.startingMetrics` and `ScenarioDesign.startingMetrics` are
  optional fields carrying all eight metrics. `materializeScenarioDesign` reads
  `design.startingMetrics ?? baseScenario.startingMetrics`, matching how
  `mandate`, `constraints`, and `startingCapital` already behave.
- Optional, not required, because inheriting is the right default for the two
  paths that have a real parent: cloning a built-in in the Designer, and taking
  a new version of an existing design. Only a scenario that means a *different*
  organization has to say so.
- Shape validation (eight numeric keys) happens in `parseScenarioBlueprint`
  alongside `scoringWeights`, which now shares one `validateMetricSetShape`
  helper. The 0–100 range check happens in `validateScenarioDesign`, keeping the
  split the module already documents: shape at the parser, content rules at the
  existing gates. Out of range is an error rather than a warning because every
  other metric value in the engine is clamped to 0–100, so an out-of-range
  posture would silently become a different scenario on turn one.
- `assessScenarioQuality` warns when all eight metrics start at the same value.
  That is the blank canvas's placeholder, not an organization, and a flat
  posture makes every dimension equally ready — so ADR-0028's absorption and
  compounding rules cannot distinguish it from any other flat scenario.
- The prompt now has an "organization" section that requires both fields and
  explains what each is for in terms of the decision it changes, and the worked
  example demonstrates them: a regulated provider strong on governance and
  alignment, weak on momentum and value, judged on clinician trust and patient
  safety.

## Consequences

An authored posture is not cosmetic. `getScenarioThresholdGuidance` and
`calibrateConfigForScenario` both read `startingMetrics`, so stating one moves
the recommended thresholds and the outcome bands for that scenario
automatically. This is the intended behaviour — it is what makes the posture a
lever rather than flavour text — but it means an implausible posture yields a
scenario with little headroom. The quality warning catches the flat case; it
does not catch a posture that is merely badly chosen, which needs simulation
(`tools/README.md`), exactly as ADR-0029 says of every other content rule.

Two gaps are left open deliberately, and are recorded rather than hidden:

- **The Designer has no posture editor.** It has a scoring-weights panel and no
  equivalent for starting metrics. An imported posture round-trips correctly on
  the design record and survives cloning, but it is invisible and uneditable in
  the authoring UI. A scenario built from scratch on the blank canvas therefore
  still cannot state a posture at all.
- **`assessScenarioQuality` still runs only on blueprint import.** Every content
  check has this property, not just the new one, so a from-scratch design never
  hears about a flat posture. Both gaps point at the same missing surface, and
  closing them is one piece of work rather than two.

Storage needs no migration: the field is optional on a record already inside the
versioned envelope, so existing designs read back unchanged and inherit as they
did before.
