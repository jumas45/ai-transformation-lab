# ADR-0046: Every dated question lets a player ask

- Status: Accepted
- Date: 2027-01-01

## Context

ADR-0045 let a player ask to move a date in Cloud Velocity only. Questioning a
date is a lesson for every scenario that has dates. Adding the same option
everywhere, unchanged, caused three problems:

- In two scenarios, always asking met every goal in more than half of the draws.
- In ten, asking about a movable date scored no better than missing it in
  silence. What a board counts changes what each choice is worth.
- The same words in 14 scenarios would read as a template.

## Decision

- All 14 scenarios with dated questions offer the option. Agents in Production
  has no dated questions.
- Each scenario has its own title, summary and replies. No reply is used for two
  different dates.
- Two settings tune a scenario. `yesGain` adds goodwill to a yes, so asking beats
  silence. `rushCost` takes staff trust for a no, because the team now has to
  rush. A no still costs less than missing a real date in silence.
- Tests hold this in every scenario. Always asking, and always picking any one
  position, may meet every goal in at most half of the draws.
- A player who asks about every date but reads everything else may do no better
  than half, or than the same player taking the middle choice on every date.
  Reading half the questions well already earned that much in some scenarios.

## Consequences

- The default score goal moves by one point in The Billable Hour, Public Value,
  Shadow AI Crisis and Legacy Transformation.
- Asking about every date while reading the rest meets every goal in 21% to 54%
  of 300 runs, depending on the scenario. It is highest in Shadow AI Crisis,
  where the middle choice on every date gets 58%.
- Always asking in Legacy Transformation sits on the limit: 50% of the test's
  draws or fewer, and 52% of a separate 300. Measure it again before changing
  that scenario.
- A new dated scenario needs an entry in `DATE_REQUESTS`.
- Custom and imported scenarios cannot offer the option yet.
