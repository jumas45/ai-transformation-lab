# MVP Product and Implementation Scope

## Product outcome

The MVP is a complete, local-first executive decision simulation. A user can
choose from fifteen built-in industry and reusable core scenarios, configure
and complete a randomized sequential experience, receive deterministic
consequences, review a board-ready executive report, save an in-progress run,
and reopen completed runs stored on the same device.

## Included experience

- Learning Mode with pre-decision guidance and post-decision coaching
- Assessment Mode with guidance withheld until the final report
- Balanced, Growth, and Resilience threshold presets
- Editable success, risk, workforce, and transformation-debt thresholds with
  scenario-specific recommended ranges and non-blocking realism warnings
- Threshold customization collapsed by default to keep first-time setup simple
- Immutable per-session configuration snapshot
- Fifteen built-in scenarios covering ten industry contexts and five reusable
  enterprise challenges, three of them hand-authored (ADR-0035)
- Left-side scenario selection grouped into industry, reusable core challenge,
  and custom scenario categories
- Six evidence-backed question variants for every built-in decision stage: one
  primary round and five reframings of the same decision. In the twelve
  generated scenarios the variants are instantiations of a shared contract, not
  six independently authored decisions — but what they offer, and what each move
  is called, vary by stage and by what the question asks (ADR-0030, ADR-0033)
- Ordered scenario designs containing 2–15 editable stages
- Stage add, duplicate, rename, remove, and reorder controls
- A fourth option on questions with a date: ask whoever set it to move it
  (ADR-0046)
- Seeded selection of one replay-safe question per stage
- Guided seven-step question authoring with live player preview and validation
- Dynamic question choices with a two-choice minimum and add/remove controls
- Safe clone and immutable revision workflows for reusable questions
- Custom scenario assembly with exact question-version pinning and explicit
  revision adoption
- Draft, published, and inactive scenario states with immutable published
  revisions
- Whole-scenario cloning, new-version editing, reactivation, and confirmed
  non-cascading deletion
- Decision rationale capture without a redundant confidence input
- Immediate, delayed, and cross-dimension consequences
- Explainable contribution ledger and deterministic state snapshots
- Live transformation metric panel with simulated-value labeling
- Accessible metric definitions with scoring and high/low interpretation guidance
- Final readiness score, outcome band, trajectory, strengths, and watchouts
- Advanced scenario scoring weights inherited through cloning and fixed in
  published scenario versions
- Goal Attainment summary showing the achieved value, configured target, and
  met/not-met status for all four success criteria
- Evidence-linked decision timeline and executive reflection questions
- 30-, 60-, and 90-day action plan
- Deterministic controlled comparison for any completed decision, with explicit
  original/alternate choices and metric deltas
- Browser print workflow for PDF output
- Explicit Start New, Continue, and Previous Plays home sections
- Distinct forward, resume, and history icons for the three home sections
- Meaningful SPA URLs, contextual back actions, persisted-detail deep links,
  and unsaved-change warnings
- Automatic local save after every decision, and resume for all in-progress
  runs, with confirmed discard
- Separate completed-run archive, review, and confirmed deletion

## Simulation boundaries

The scoring engine is independent of generative AI. A new run receives a fresh
seed that selects one authored question from each decision-stage pool. The seed
and selected question IDs are stored with the session, so save, resume, history
review, and counterfactual replay use the exact same questions.

The MVP question sequence is seeded, ordered, and not branching. A controlled
comparison changes one selected answer, holds the same questions and all other answers
constant, and recalculates immediate, delayed, and interaction effects. It does
not select different downstream questions or answer choices.

Every displayed metric
change can be traced to a scenario option, delayed effect, or explicit
cross-dimension rule. Replaying the same seed, decisions, and configuration
produces the same question mix and metric trajectory.

The final score is decision support, not a forecast or universal benchmark.
All values are labeled as simulated. Thresholds are organization-adjustable;
scenario-specific guidance communicates credible ranges without preventing an
administrator from intentionally choosing a more aggressive or permissive goal.

## Local persistence boundary

The MVP intentionally uses a versioned `localStorage` adapter for sessions,
history, authored question revisions, and scenario designs:

- no account is required
- no organizational data leaves the browser
- progress is available only in the same browser profile
- all in-progress runs are retained and ordered by most recent save
- clearing browser storage deletes saved progress
- cross-device sync, multi-user sessions, and enterprise audit retention require
  a later database-backed adapter
- deleting a custom scenario never deletes shared questions or completed-run
  history

## Deferred beyond this MVP

- Authentication, SSO, tenancy, and role-based access control
- Live facilitator and participant collaboration
- Branching scenarios where decisions choose which questions come next
- Organization document upload and scenario generation
- Multi-user scenario review, approval, and organization-wide publishing
- Server-side PDF generation
- Cohort analytics and benchmarking
- LMS, HR, collaboration, and work-management integrations
- Enterprise-grade retention, audit, and cross-device synchronization

These features require backend services and are deliberately separated from the
validated local simulation core.
