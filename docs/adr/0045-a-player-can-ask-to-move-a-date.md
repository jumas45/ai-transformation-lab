# ADR-0045: A player can ask to move a date

- Status: Superseded by ADR-0046
- Date: 2027-01-01

## Context

ADR-0040 made some deadlines false. A player could read who chose a date, but
could only meet it or let it pass. Asking the person who set it to move it is
often the real decision, and the simulator had no way to do that.

## Decision

- In Cloud Velocity, every question with a date gets a fourth option, "Ask to
  move the date". The existing options keep their prices and order.
- The option reads the same for a real and a movable date. The reply is shown
  after the choice, in both modes, and goes into the AI review.
- A movable date moves, and asking scores slightly better than quietly taking
  the time. A real date stands, and asking costs momentum, alignment and value.
  That is still better than missing it unannounced.
- Tests hold the balance. Always asking, and always picking any one position,
  may meet every goal in at most half of the draws. Asking only when the
  evidence says the date can move must meet them in at least 70%.
- It starts in one scenario. Others join by adding rows to `DATE_REPLIES`.

## Consequences

- The calibrated balanced score goal in Cloud Velocity rises from 63 to 64.
- A player who asks about every date and reads everything else met every goal in
  47% of 400 runs. That is close to the limit, so measure it again before adding
  the option to another scenario.
- Imported and custom scenarios cannot offer the option yet.
- A scenario that joins needs one reply per stage for each kind of date.
