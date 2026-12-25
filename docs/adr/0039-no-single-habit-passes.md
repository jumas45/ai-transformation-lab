# ADR-0039: No single habit passes more than half the time

- Status: Accepted
- Date: 2026-12-25

## Context

Bots that repeated one choice exposed a flaw the margin rule (ADR-0037) missed.
Always laying foundations met every goal in 87% of 312 runs across 13 scenarios,
without reading a question. In the two hand-authored scenarios, always taking
the first listed option passed over 95% of the time.

## Decision

- Three of the six questions at each generated stage carry a written deadline.
  Groundwork costs more there, small commitments cost a little more, and moving
  in time pays.
- In the capacity question, groundwork draws on the people already short, and
  the options have their own wording.
- In the pressure test, a half measure leaves exposure open and ignoring the
  warning partly comes true.
- The order options are listed in turns with the stage and question.
- Agents in Production has the same kind of costs written case by case.
- `src/test/decision-margin.test.ts` fails if any single habit meets every goal
  in more than half of 24 draws.

No option is removed and no engine rule changes.

## Consequences

- Scores and calibrated goals change, so results are not comparable with runs
  played before this change. A saved run in progress resumes with new effects.
- Cloud Velocity and Shadow AI Crisis have small scorecard shifts to keep their
  goals reachable and meaningful.
- The check that scaling early is wrong now covers openings with no deadline.
- The 50% limit is a judgment call and the numbers are game balance, not
  evidence about real programs.
