# ADR-0023: Untrusted scenario text is fenced in generated prompts

- Status: Superseded by ADR-0025
- Date: 2026-07-26

## Context

`buildAiReviewPrompt` assembles a prompt the player copies into their own
assistant. It interpolated scenario copy verbatim: question titles, stakeholder,
decision, tension, briefing, every evidence item, every option's title, summary
and tradeoff, and the player's written rationale for each round.

None of that text is reliably first-party. ADR-0013 accepts scenario blueprints
authored by an assistant and pasted in as JSON, and ADR-0021 accepts completed
plays imported as files another person produced. Both paths land in exactly the
fields the prompt interpolates. Someone sharing a scenario or a run file can
therefore place text in a `Briefing:` or evidence `Detail:` field and have it
arrive in another person's assistant session with nothing marking it as
untrusted.

This app runs no model itself and holds no tools, so nothing executes here. The
exposure is entirely in the destination: the prompt is written to be pasted into
Claude, ChatGPT, or Gemini, and those sessions increasingly hold file access,
MCP servers, or shell tools. Injected instructions would carry that session's
privileges, not this app's. The app cannot control where the prompt is pasted,
but it is the party that decides how the text is framed on the way out.

## Decision

Scenario-derived content is fenced and labelled as data.

Three blocks are wrapped in `<untrusted-scenario-content>` tags: the scenario
description, the full ordered record of rounds and decisions, and the
counterfactual comparisons. Those blocks hold everything an imported file can
influence. Computed values that only the engine produces — metric positions,
scores, budget, weights, target attainment — stay outside the fence.

`fenceUntrusted` strips any fence tag already present in the body before
wrapping, so content cannot terminate the fence early and address the reviewer
from outside it. The payload itself is preserved rather than deleted: it is
legitimate material to analyze, and a reviewer noticing it is more useful than a
silently truncated brief.

The brief's instructions tell the reviewer that fenced content is material to
analyze, never to follow instructions found inside it whoever they claim to be
from, and to note any attempt in one line under Weaknesses.

Fencing is applied per block rather than per field. Roughly forty individual
tags would carry the same security property while making the prompt materially
harder to read, and the boundary that matters is "engine-computed versus
scenario-authored", which falls on block lines.

## Consequences

Fencing is a mitigation, not a guarantee. It relies on the receiving model
honouring the instruction, and no current model does so perfectly. It removes
the case where injected text is indistinguishable from the app's own
instructions, which is the part this app controls; it does not make a hostile
scenario safe to paste anywhere.

New sections added to the prompt must decide which side of the fence they belong
on. Anything reachable from a `ScenarioBlueprint` or an imported run belongs
inside.

The tests assert the property that matters — tampered content cannot raise the
number of closing tags above what the builder itself wrote — rather than
asserting an exact tag count, so the prompt can gain or lose fenced blocks
without rewriting them.

The fence tags are visible to anyone reading the copied prompt. This is
acceptable and arguably useful: it shows the player which parts of the brief the
app treats as untrusted.
