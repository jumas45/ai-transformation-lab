# ADR-0015: Gated two-step run setup with an explicit launch confirmation

- Status: Accepted
- Date: 2026-07-26

## Context

The Start New view presents two numbered steps side by side: step 1 chooses the
scenario, step 2 configures the run. Both steps ship with working defaults —
the scenario select is preselected, and mode and threshold preset default to
Learning and Balanced. Launch Simulation therefore used to be clickable on
first paint, and it lived inside the step 2 card next to Open Scenario Designer.

Two problems followed. Numbered steps implied a sequence the UI did not
enforce, so nothing signalled that step 2 existed or mattered before launching.
And because every control was pre-filled, "the user engaged with this step"
could not be inferred from the values themselves — a user who accepted every
default was indistinguishable from one who never looked.

## Decision

Gate the flow on two explicit user confirmations rather than on inferred state:

- Step 2 renders faded and `inert` until step 1 is confirmed with a
  **Continue to setup** button. On mount, focus goes to the step 1 scenario
  select; on confirmation, focus moves to the step 2 card (`tabIndex={-1}`).
- Step 2 carries an **I have reviewed this setup** checkbox.
- Launch Simulation moves out of the step 2 card into a centered action below
  both steps. It is enabled only when both confirmations are set and the
  threshold config validates, and it is described by a hint line that names
  whichever precondition is still outstanding.

Both flags are local UI state in `LandingAndSetup`. They are not persisted, not
part of `SimulationConfig`, and never reach the engine or storage — they gate
presentation only, so run behavior, seeding, and replay are untouched.

Changing the scenario clears both flags and re-locks step 2. Threshold guidance
is scenario-specific, so a review carried out against the previous scenario is
stale; the alternative — keeping the confirmation once given — would let a user
launch a scenario whose setup they never actually saw.

Open Scenario Designer moves to the home header beside How simulation works,
since authoring is not a step in run setup and should not be reachable only by
scrolling through it.

## Consequences

Launching a run costs two extra clicks on the primary path. That is the point:
the gate buys a visible reason for the step numbering and a guarantee that the
run configuration was seen at least once before a 20–30 minute session starts.
If the friction proves unwelcome, the cheapest reversal is to default both
flags to `true`, which restores the previous behavior without touching layout.

Because defaults alone no longer enable Launch, every test that starts a run
must pass through both gates; `completeSetup` in `src/test/App.test.tsx` exists
for exactly that and should be used instead of clicking Launch directly.

Fading step 2 relies on `inert` to keep locked controls out of the tab order,
rather than `pointer-events: none` alone, which would leave them keyboard
reachable while visually disabled.
