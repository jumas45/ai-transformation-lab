# ADR-0013: AI-assisted scenario blueprint import

- Status: Accepted
- Date: 2026-07-25

## Context

Authoring a scenario in the Scenario Designer is fully manual: the author adds each
stage and writes every question — briefing, evidence, two or three options with
per-metric effects, framework, coaching, and action — through a seven-step wizard. A
full five-stage scenario is dozens of fields, which is a high barrier for a new author.

We want a faster path that leans on general-purpose LLMs (Claude, ChatGPT, Gemini)
without adding a backend, an API key, or a runtime dependency on any provider. The app
remains a static, browser-only, deterministic simulator.

A structural constraint shapes the design: a `ScenarioDesign` never stores questions
inline. It stores *references* (`questionId` + `version`) to published `QuestionRevision`
records that live separately in the question library, and `materializeScenarioDesign`
resolves those references at play time. A one-shot import must therefore create two kinds
of records — published question revisions and a draft scenario design that pins them.

## Decision

Add a pure module `src/scenario-blueprint.ts` with a friendly, flat **blueprint** schema
(`ScenarioBlueprint`: scenario metadata plus `stages[].questions[].evidence/options`)
that omits every internal id and version.

- `buildScenarioBlueprintPrompt` produces a detailed copy-paste prompt that specifies the
  schema, the eight metrics (noting `riskExposure` and `transformationDebt` are inverted),
  the value rules, and a complete worked example (`SCENARIO_BLUEPRINT_EXAMPLE`). The user
  runs the prompt in any LLM.
- `parseScenarioBlueprint` performs JSON and shape/type guards strong enough to make
  conversion safe; content rules are deferred to the existing gates.
- `blueprintToScenarioRecords` converts a blueprint into published `QuestionRevision`s plus
  a draft `ScenarioDesign`, generating all ids, versions, and references.
- `importScenarioBlueprint` orchestrates parse → convert → validate, reusing the existing
  `validateQuestion`, `validateScenarioDesign`, and a `materializeScenarioDesign`
  round-trip. It only returns records when every validation passes, guaranteeing an
  imported scenario is as valid as a hand-built one.

The Scenario Designer presents a choice when the author clicks New Blank Scenario —
Configure manually or Autogenerate with AI help. A successful import saves the questions
(published) and scenario (draft), then opens the draft in the existing scenario builder
for review and publishing.

The LLM call itself stays out of the app: the user copies a prompt and pastes back JSON.

## Consequences

- The generative model only produces readable content; all id/version bookkeeping and
  validation stay in one place, so imports rarely fail on structure and never bypass the
  validation gates.
- The prompt and parser can drift apart; a test imports `SCENARIO_BLUEPRINT_EXAMPLE` to
  guarantee the advertised shape always parses and validates.
- No provider dependency, API key, network call, or new persistence: the module is pure
  and the import reuses the existing question/scenario adapters. Reversing the feature is
  low-cost.
- The blueprint is a new external contract. Changing it means updating the prompt schema,
  the parser, and the example together.
