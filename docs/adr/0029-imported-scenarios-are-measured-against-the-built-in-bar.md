# ADR-0029: Imported scenarios are measured against the built-in bar

- Status: Accepted
- Date: 2026-07-28

## Context

The import gate answers "is this scenario valid?" — every field present, every
metric real, every stage carrying a question. It has never answered "is this
scenario worth playing?", which is a different question and the one the defects
in the July 26 product review, since removed, were about. A blueprint in which every option
improves the same four metrics, nothing lands later, and no decision touches
workforce trust passes validation completely, and produces exactly the flat
simulation the built-in packs had to be fixed to stop being.

That matters more for generated content than for hand-authored content. An
assistant given the old prompt had no reason to produce anything else: the
prompt described the schema and asked for "a distinct risk/reward profile"
without saying what makes one decision worth offering alongside another.

## Decision

State the bar in the prompt, and check it on the way in.

`buildScenarioBlueprintPrompt` gained a "Decision quality" section carrying the
rules the built-ins now hold to: no option may be dominated, every option needs
a `delayedEffects` entry, the three option shapes must pay different amounts at
different times, every metric must be moved by something, and the numbers must
vary between questions. The worked example embedded in the prompt was brought up
to the same bar — a test asserts the example produces no warnings, so the prompt
can never preach a standard its own example breaks. Bringing it up found a real
dominated option in it: quiet containment had no upside left once its delayed
consequence was added, and it needed the reason anyone actually chooses it.

`assessScenarioQuality` (`src/scenario-quality.ts`) checks a materialized
scenario for three things and returns plain-language warnings:

- options with no second-order consequence,
- options dominated by a sibling — worse or equal on all eight metrics once
  delayed effects are counted, so no situation makes them the right call,
- metrics that no option anywhere moves.

`importScenarioBlueprint` returns these as `warnings` alongside a successful
import. They never block: the scenario opens as an editable draft with the
report shown above the form, and the author decides. A scenario that is thin is
still a scenario; a scenario that is invalid is not, and that distinction is
what separates warnings from the existing errors.

The two analysis scripts written to investigate these defects are kept, in
`tools/`, outside `src/` so Vitest does not collect them and `tsc` does not
check them. `tools/README.md` explains what to read in their output.

## Consequences

All thirteen built-in scenarios pass the check with no warnings, which is what
makes it a bar rather than an opinion — a test asserts it, so weakening the
content weakens a test.

The checks are necessary conditions, not sufficient ones. They are static, so
they catch a decision that can never be right and a dimension the scenario
cannot move, but they cannot tell whether the balance between options is
interesting: the old packs' speed option was never the best choice in 408
questions and was not dominated in a single one of them. Static analysis cannot
see that, because it is a fact about paths through a whole run rather than about
one question. That is what `tools/decision-structure.mts` is for, and the
distinction is written into both the module doc and `tools/README.md` so the
warning is not mistaken for a guarantee.

Running the check against the built-ins earned its keep immediately: it found
two dominated options in the hand-authored reference scenario, in a codebase
whose content had just been through the July 26 content audit without either
being noticed. They are fixed in ADR-0028.
