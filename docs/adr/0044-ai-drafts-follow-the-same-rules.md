# ADR-0044: AI drafts follow the same rules as the built-ins

- Status: Accepted
- Date: 2026-12-25

## Context

ADR-0039 to ADR-0043 changed what makes a built-in scenario worth playing. The
prompt for writing a new one with an outside AI still described the older game,
and nothing told an author when a draft could be won without reading it. The
prompt's own example could be won with three different habits.

## Decision

The prompt states the rules with numbers an assistant can follow, and the JSON
has optional fields for them: `deadline`, `evidenceFavors`, `marks` and `memory`.
The first two are author's notes and are never shown in a run.

`src/scenario-rules.ts` plays an imported or edited scenario 24 times with each
of eight shortcuts, and once more following the evidence, and reads its dates,
budget and memory. It warns and never blocks. A habit is flagged above 60%, not
50%, because 24 games can land above the true rate by chance.

Goal limits for an import are worked out from that scenario, not from the blank
template it starts from.

`src/test/article-claims.test.ts` checks what the published article says about
the simulator, and that the prompt passes the same lessons on.

## Consequences

Older JSON still imports, with more warnings. Forty random scenarios built only
from the prompt's numbers were imported while this was written: 38 had no
warnings and 2 were told that following the evidence paid too little. That shows
the numbers work, not that every assistant will follow them.

The checks cannot judge whether a story is believable or an invented company is
too close to a real one. A person still has to read it.
