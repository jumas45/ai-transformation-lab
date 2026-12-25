# ADR-0041: Executives react and remember in every scenario

- Status: Accepted
- Date: 2026-12-25

## Context

Choice memory (ADR-0038) covered one scenario and read like a system message.
Stakeholders were labels on questions, and their response repeated the option's
own trade-off. The author asked for both to be extended, without limiting
choices.

## Decision

- Five invented executives stay for the whole run. Each owns some of the eight
  scores, each score has one owner, and support is the average health of those
  scores. It is a reading, not a ninth score, and nobody can end the run.
- After a choice, the person most pleased and the person most troubled speak.
  The report closes with where each of them stands.
- All 15 scenarios have memory from the second stage on. In 14 of them each
  stage has two lines of its own, spoken by whoever would remember: ownership
  (chief executive), evidence (finance), controls (security), staff trust
  (people) and technical groundwork (technology).
- Memory still never removes or reprices an option.
- The reading-player test now covers the three hand-written scenarios too, using
  the option their evidence supports.

## Consequences

- Scores shift slightly, so they are not comparable with earlier runs.
- A new built-in scenario needs memory lines, and a new hand-written option
  needs marks. A missing mark fails at load.
- Memory lines describe a pattern, so several earlier choices can lead to the
  same line.
- Questions copied in the Scenario Designer keep their memory. Questions written
  from scratch there have none.
