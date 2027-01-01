# Scenario Designer

## Purpose

The Scenario Designer lets a non-technical author create executive decision
questions and assemble playable randomized scenarios. It is local-first for the
MVP: drafts, published revisions, and scenario configurations stay in the
current browser profile.

## Built-in and custom authoring boundary

Built-in questions and scenarios are immutable. In the Question Library, a
built-in card exposes only a **View Details** action that opens a read-only
panel showing the briefing, tension, evidence, decision choices, tradeoffs,
frameworks, coaching, and practical actions. Built-in cards never show Clone,
New Version, Edit, or Delete.

Creating and deleting questions happens only in the context of a custom
scenario. The Scenario Designer hero no longer offers a global "Create New
Question" action. Instead there are two ways to author a question:

- Each saved custom scenario card exposes a **Create Question** action that
  opens an empty wizard, then publishes the question into the library. It is
  never seeded from a base playbook's authored content.
- Inside the scenario builder, each stage exposes its own **Create Question**
  action that opens a blank wizard locked to that stage. Publishing the question
  attaches it to that stage's pool and returns to the builder with the scenario
  draft intact.

## Starting a scenario

The hero offers two explicit choices:

- **Clone Selected Scenario** copies the selected base playbook's stages and its
  full question pool into an editable custom draft.
- **New Scenario** asks how you want to build it, and does not take the open
  scenario as a base.

New Scenario leads with **Autogenerate with AI help**, which builds a prompt to
paste into Claude, ChatGPT, or Gemini and imports the returned JSON as a draft.
Only the scenario description is required. Everything else is optional and is
folded into the prompt only when filled in: **Scenario name**, **Executive
mandate**, **Known constraints** (one per line), **Industry**, **Investment
envelope**, **Number of stages**, and **Number of questions per stage**
(default 4). Each stage's first question is the primary round; the rest are
alternate variants of the same decision, so a higher count yields more replay
variety from the seeded pool.

The generated prompt also asks the assistant for the two things that make a
scenario about a specific organization rather than a generic one: where it
already stands before the first decision, and what its board counts. Both are
scored, not narrated — the same decision pays differently depending on them
(ADR-0031) — and an import that starts every metric at the same value is
flagged in the import report.

The prompt also carries the rules the built-in scenarios are tested against
(ADR-0044): no single habit wins, some deadlines are real and some could move,
money can run out, the evidence supports one option, and executives remember
earlier choices. The JSON has fields for them:

- `deadline` on a question: `real`, `movable` or `none`. Never shown to a player.
  Scenarios you build or import cannot offer the option to ask for a later date
  yet (ADR-0046).
- `evidenceFavors` on a question: the number of the option the evidence supports,
  counting from 1. Never shown to a player.
- `memory` on every stage after the first: a `theme` with a `strength` and a
  `gap` line. Themes are `ownership`, `controls`, `staffTrust`, `evidence` and
  `groundwork`.
- `marks` on an option: 1 or -1 for any theme it builds or weakens.

- `bestAt` on an option: two metrics where it should win. This is a planning note
  for the assistant. The importer ignores it and judges the numbers.

All five are optional, so older JSON still imports. After an import the quality
check plays the scenario 24 times with each shortcut and lists what falls short.
Nothing in that list blocks saving or publishing. **Copy fixes for your AI**
copies the list as a message for the assistant that wrote the JSON. Goal limits
come from what the scenario itself can reach unless the JSON sets them.

**Start from Scratch** is the secondary option. It starts an empty draft with
two stages and no questions, which you build up with in-builder question
authoring. A from-scratch scenario is parented to a neutral blank canvas rather
than a built-in playbook (ADR-0016), so its industry, mandate, constraints,
scoring weights, and threshold recommendations all begin neutral and are yours
to set. Its question library starts empty too — no built-in questions are
offered.

Starting metrics are the exception: the blank canvas opens every metric at 50,
and the builder has no editor for them. A scenario that means a particular
organization — one that has already built its controls, or one with delivery
speed and no governance — has to come in through the AI path, which asks for a
posture and carries it onto the design (ADR-0031). A posture imported that way
survives editing and cloning, but is not visible in the builder.

## Question authoring workflow

The guided wizard keeps every question structurally consistent:

1. **Purpose and placement** sets the decision stage, player-facing title,
   prompt, and stakeholder. The question ID is internal identity: it is
   generated when the question is created, cloned, or imported, kept unique
   against the whole library, and never shown or edited in the wizard.
2. **Situation and tension** describes the business context and primary
   tradeoff.
3. **Evidence** supplies the facts available to the player.
4. **Decision choices** defines two or more credible choices, summaries,
   tradeoffs, and simulated budget costs. Authors can add or remove choices;
   the wizard removes only the selected choice and prevents reducing a question
   below two. At the minimum, it replaces the remove controls with guidance to
   add another choice first.
5. **Consequences** maps the current set of choices to the eight simulation
   metrics.
6. **Coaching and application** connects each current choice to a framework,
   explanation, practical action, and tags.
7. **Validate and publish** checks completeness before making the revision
   available to scenarios.

A live player preview remains visible while authoring on larger screens.

## Question library

The Question Library groups revisions by their assigned decision stage in
simulation order. Each stage section shows its title, question count, and only
the cards assigned to that stage, making the available question pool easy to
scan. Built-in cards offer View Details only; custom cards offer the authoring
actions below.

Every card shows exact-revision usage:

- **Unused** means no playable scenario references that `questionId + version`.
- **Used by one scenario** identifies a single reference.
- **Used by multiple scenarios** shows the total; hover or keyboard focus lists
  the scenario names.

The built-in Silicon Horizon scenario counts as a reference for its built-in
questions. Saved custom scenarios count only the revisions they explicitly pin.

Unused custom revisions may be deleted. Delete is never offered for built-in or
referenced revisions, and deleting always requires confirmation because it
permanently removes that revision from local browser storage.

## Clone or new version

These actions apply to custom questions. Use **Clone** when the new question
should be independent. The clone receives a
new, automatically unique question ID and starts at version 1. Editing or publishing it cannot affect
the source question or scenarios that use the source.

Use **New Version** when the question remains conceptually the same and the
author wants to preserve its lineage. This creates the next draft revision under
the same question ID.

Published revisions are immutable. Drafts remain editable.

## Scenario lifecycle

Custom scenarios use an explicit lifecycle:

- **Draft** is editable and private to the Scenario Designer. It cannot be
  selected or launched.
- **Published** is playable and locked. Changes require a new draft version.
- **Inactive** remains stored for reference but is hidden from the simulator
  launcher. It can be reactivated or permanently deleted.

Authors can save an incomplete draft at any time. Publishing validates the
scenario name, stage limits, unique stage IDs, stage titles, and at least one
question in every stage.

Use **New Version** to revise a published scenario while its current published
version remains playable. Publishing the new draft makes it the playable
version. Use **Clone** to create an independent version-1 draft that can be
customized without affecting the source scenario.

Built-in scenarios are immutable and cannot be deactivated or deleted. They can
be cloned into a custom draft.

Draft deletion and permanent inactive-scenario deletion both require
confirmation. Deleting a draft removes only that revision. Permanently deleting
an inactive scenario removes every saved revision in that scenario lineage.
Neither action deletes referenced questions or completed-run history. An
inactive scenario still counts as using its pinned questions until the scenario
is permanently deleted.

## Scenario briefing and budget

Alongside the scenario name and summary, the builder edits three fields that
frame the run for the player:

- **Executive mandate** — the one-line charge shown on the run's briefing page.
- **Known constraints** — one per line; each becomes a listed constraint. Blank
  lines are dropped on save.
- **Investment envelope (USD)** — the starting budget a run spends against. An
  option the player can no longer afford is closed, but the least expensive one
  stays open if nothing fits, so a tight envelope cannot strand a run.

These are seeded from the base scenario when a draft does not set them, so a
clone starts with the source's framing and can override any of the three.
AI-imported scenarios carry their own mandate, constraints, and starting capital
into these fields on import.

## Scenario stages and question pools

A scenario contains 2–15 ordered decision stages. Authors can:

- add a blank stage
- duplicate a stage with its pinned question pool
- rename a stage
- move a stage up or down
- delete a stage while keeping at least two

Each stage must contain at least one published question and may contain several.
The seeded selection engine draws one question from every stage and runs the
stages sequentially from top to bottom. A stage's picker only offers questions
authored for that stage, so a question written for one stage is not accidentally
pooled into another. To add a decision that does not exist yet, use the stage's
Create Question action.

Select a built-in scenario on the simulator landing page before opening the
designer, or switch the Starting Scenario inside the designer, to use that
scenario's stages and question library as the template.

## Advanced scoring settings

Each of the eight metrics carries its own weight. The default is 12.5% per
metric, giving every metric equal influence. Risk exposure and transformation
debt count inverted (100 − value), so their weight rewards keeping them low. The
overall score is the weight-weighted sum of the eight metric contributions,
divided by the total weight.

Clone a built-in or published custom scenario to change these weights without
altering the source. Every weight must be non-negative and the eight must total
100%. Scoring weights are saved with the scenario version and run snapshot so
live progress, reports, history, and controlled comparisons remain reproducible.
Runs should only be benchmarked against runs using the same scenario version and
weights.

Scenarios and runs saved before per-metric weights used a two-group Positive
Outcomes / Risk and Debt split; those are read as equivalent per-metric weights
and score identically. See ADR-0012.

The MVP deliberately does not expose branching rules, loops, hidden
prerequisites, or choices that replace downstream questions. Add another stage
when another decision point is needed. This keeps scenario behavior easy to
explain, test, save, replay, and maintain.

Each scenario stores exact `questionId + version` references. Publishing a new
question version does not update existing scenarios. To adopt it:

1. Open **New Version** on the published scenario.
2. Select the new revision and remove the old revision if it should no longer be
   drawn.
3. Save the draft, then publish it when the revision is ready.

The warning in the editor confirms that the pinned versions remain unchanged
until save.

Previously saved five-stage scenarios remain compatible. They receive the
original Silicon Horizon stage definitions when reopened, and legacy scenario
records are normalized as published version 1.

## MVP storage and limitations

Question revisions use `atl.questionLibrary.v1`; scenario designs use
`atl.scenarioDesigns.v1`. Both keys are managed by
`src/local-storage-adapter.ts`.

Clearing browser site data removes authored content. The MVP does not include
cross-device synchronization, collaborative editing, approvals, import/export,
or organization-wide publishing. Those capabilities require a database-backed
adapter and identity model.
