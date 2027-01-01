# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog.

## [Unreleased]

### Added

- When a question has a date, you can ask whoever set it to move it. The answer
  appears after you choose. A date picked for convenience moves, and a real one
  does not, which costs you days and goodwill. It is in all 14 scenarios that
  have dated questions, each with its own wording and answers (ADR-0045,
  ADR-0046). The default score goal moves by one point in Cloud Velocity, The
  Billable Hour, Public Value, Shadow AI Crisis and Legacy Transformation.
- Added SEO and social-sharing metadata (`description`, canonical URL, Open Graph,
  and Twitter Card tags) in `index.html`, along with a brand SVG favicon, a
  self-hosted `1200×630` Open Graph preview image, and `robots.txt` in `public/`.

## [0.1.0] - 2026-12-26

First public release.

### Changed

- Agents in Production is the scenario selected when the app opens. Every other
  scenario is still in the list.

### Added

- The AI prompt in the Scenario Designer now asks for what the built-in scenarios
  have: real and movable deadlines, money that can run out, a right answer that
  changes, and executives who remember earlier choices (ADR-0044).
- The quality check plays a scenario with eight shortcuts and says which ones win
  too often. It also checks dates, budget, memory and whether following the
  evidence pays. "Copy fixes for your AI" sends the list back to the assistant.
- Pasted JSON can have a code fence or a sentence around it.
- A run saves by itself on this device after every decision. Closing the tab no
  longer loses it; find it under Continue.

### Fixed

- The AI prompt says how far ahead the right answer may be, and asks what each
  option is best at before any numbers. Its own example had one option that was
  better at almost everything, and drafts copied that.
- The quality check says where a weak option comes closest to being useful. It
  also notices when an option repeats the amount a deadline is worth.
- The situation text no longer repeats what the date card says. It gave away who
  set a deadline before the player opened the evidence. The quality check looks
  for this in custom scenarios too.
- "Copy fixes for your AI" includes the JSON format, so an assistant working from
  an older prompt can still correct the file. It also appears when an import is
  rejected.
- The two analysis scripts in `tools/` run again. They stopped when budgets were
  lowered, because they tried options the player could no longer afford.
- Agents in Production no longer lets a player win by always taking the first
  option listed. That passed 64% of games. The options are the same, in a varied
  order.
- Goals in an imported scenario come from what that scenario can reach. They were
  limited by the blank template and could be too easy.
- A copied question keeps the effect of earlier choices. The executive still
  spoke, but the options no longer changed.
- Dialogs fit the screen. On short laptop screens and sideways phones the
  buttons in "Choose a scenario to work on" were cut off or out of reach. The
  list now follows the arrow keys.
- "What changed" shows one total for each score. It could list the same score
  twice, such as risk down 7 and up 4.
- Every screen of a run opens at the top. Stages used to open part way down,
  past the situation, and results opened past the executives' reactions.
- The home page introduction no longer collapses to a thin column on tablets.

### Budgets

- Money can now run out in the 13 scenarios where it never did. Option prices are
  unchanged; starting budgets are lower (ADR-0043).
- An option you cannot afford stays visible with the reason. The least expensive
  one stays open if nothing else fits, so a run never gets stuck.
- Comparing a decision now says when the other choice would have left a later
  stage unaffordable, instead of failing.

### Report

- The report opens the executive list with their reaction to your last decision,
  which used to be skipped, and no longer shows the same five people twice.
- Every page a real case links to has now been read against its wording. That
  corrected the Samsung, Klarna, Copilot and Watson cases. Legacy Transformation has
  its first case, TSB's 2018 platform move.
- Removed `zustand`, which nothing used.

### Real cases

- Learning Mode shows a real event after some choices, with a link to its source.
  There are 15, including Air Canada's chatbot ruling and Australia's Robodebt.
- They never appear before a choice. Assessment Mode holds them for the final
  report, which lists the ones your run passed (ADR-0042).

### Executives and memory

- Five invented executives follow the whole run, react to each decision in their
  own words, and close the report by showing who would back your next request.
- Earlier choices now change later questions in all 15 scenarios. No option is
  removed or repriced (ADR-0041).

### Executive report

- A chart shows readiness by stage against the goal, marks where earlier choices
  landed, and draws a replayed decision as a second line. A table holds the same
  numbers.
- Each scorecard dimension shows its path over the run, and a rise in risk or
  debt is now marked as worse rather than better.
- Strengths, watch-outs, the 30/60/90-day plan and reflection questions are
  worked out from the run. The plan no longer repeats the player's own choices.

### Content

- Some deadlines are now false urgency, and the evidence says so to a player who
  reads it. Rushing for one costs more than asking to move it. Calibrated goals
  are harder (ADR-0040).
- Always playing it safe no longer wins. Many questions now have a deadline that
  makes waiting costly, ignored warnings can come true, and options are listed
  in a varying order. All three options remain in every question (ADR-0039).
- In Agents in Production, later questions now react to earlier choices with a
  new fact or objection and different outcomes. No option is removed or
  repriced (ADR-0038).

- Each stage now shows delayed effects that just landed and the earlier choice
  that caused them.
- Rewrote Agents in Production question by question: 30 dilemmas and 90
  options with their own effects, costs and coaching, on a tighter budget.
- Generated questions now cite scenario-specific simulated figures, options no
  longer splice pressures into their sentences, and aggressive options state why
  a leader might choose them. Fixed two content errors found in review.

### Changed

- Added Agents in Production, a five-stage scenario on governing AI agents.
- Labelled scores in the run briefing as practice output, not a validated
  assessment of a leader.
- Upgraded Vitest to 4 and jsdom to 31, which clears all `npm audit` findings.
- Gave Agents in Production its own option wording.
- Fixed the in-run header pushing buttons off narrow phone screens.
- Retook the README screenshots.
- Adjusted the scorecards of six scenarios so that repeating one habit scores at least 1 point below best play (ADR-0037).

### Added

- Added a complete five-round Silicon Horizon semiconductor simulation.
- Added Learning and Assessment modes with mode-appropriate guidance.
- Added Balanced, Growth, and Resilience presets with editable validated thresholds.
- Added evidence review, decision rationale, and consequence flows.
- Added deterministic immediate, delayed, and cross-dimension simulation effects.
- Added contribution records, state snapshots, scoring, trajectory classification, and controlled comparisons for any completed decision.
- Added a board-ready executive dashboard, reflection, decision evidence, and 30-60-90 action plan.
- Added print styling for browser-based PDF report export.
- Added local save, resume, completed-run history, and completed-run review.
- Added responsive layouts, keyboard focus states, reduced-motion support, and accessible metric labels.
- Added project governance docs, ADRs, and test-first implementation guidance.
- Added a ten-question seeded pool that gives new plays varied scenarios while preserving exact save, resume, history, and replay behavior.
- Added a guided Scenario Designer with question cloning, immutable revisions, live preview, validation, custom randomized pools, and explicit version pinning.
- Made built-in questions read-only in the Scenario Designer with a View Details panel, and removed their Clone, New Version, Edit, and Delete actions.
- Moved question creation out of the Scenario Designer hero into a Create Question action on saved custom scenario cards.
- Replaced the low-contrast Starting Scenario label with an accessible name so the selector sits in a compact row.
- Split scenario creation into an explicit Clone Selected Scenario action and a New Blank Scenario action that starts with two empty stages.
- Added an Autogenerate with AI help path to New Blank Scenario that generates a detailed prompt for Claude, ChatGPT, or Gemini, then imports the returned JSON in one step; the import is validated with the same gates as a hand-built scenario and lands as an editable draft.
- Added a Number of questions per stage control (default 4) to the AI-assisted scenario prompt so the assistant generates that many variant questions per stage for replay variety, mirroring the number-of-stages control.
- Fixed two decision options that no situation could make the right call: in Silicon Horizon, the volunteer champion network and the manager coaching network were worse than their structural alternatives on every metric, because a payoff that arrives slowly — the only thing either option is — had no way to be expressed. Both now build workforce trust that keeps compounding after the decision. Found by the new import quality check, run against the built-in scenarios (ADR-0028).
- Added a quality check on imported scenarios. A blueprint that passes validation can still be flat, so an import now also reports where the scenario falls short of the built-ins — options with no second-order consequence, options dominated by a sibling so that no situation makes them the right call, metrics no decision anywhere moves, and questions that all reduce to the same set of effects, which is one decision asked repeatedly however many stages it has. The report never blocks: the scenario opens as an editable draft with the findings above the form. The AI prompt now states the same bar, and its worked example is held to it by a test (ADR-0029).
- Added `tools/decision-structure.mts` and `tools/calibration-report.mts`, which measure whether a scenario's decisions are worth making and what its presets calibrate to. They live outside `src/` and are not part of the test suite, lint, or build; `tools/README.md` explains what to read in their output.
- Added editable Executive mandate, Known constraints, and Investment envelope fields to the Scenario Designer so authored scenarios set their own briefing framing and starting budget instead of inheriting the base playbook's.
- Added Create Question inside the scenario builder to author a new question for a specific stage and attach it on publish.
- Scoped each stage's question picker to that stage's own questions instead of the entire published library.
- Lightened the Scenario Designer authoring UI by reducing heavy label and button weights and quieting the per-stage controls.
- Replaced the two-group scoring split with individual weights for each of the eight metrics, defaulting to 12.5% each and requiring a 100% total; existing scenarios and saved runs score identically.
- Added an inline warning beside the scoring total when the eight weights do not sum to 100%.
- Enlarged the question wizard step labels so each stage name is readable.
- Added dynamic decision choices in the Scenario Designer with add/remove controls and a two-choice minimum.
- Grouped the Scenario Designer question library into ordered stage sections with per-stage question counts.
- Added exact question-revision usage counts with hover/focus scenario lists and confirmed deletion for unused custom revisions.
- Added accessible metric information popovers and direction-aware gradients explaining meaning, measurement, and high/low score interpretation.
- Added nine built-in industry scenarios and four reusable core scenarios, each with deterministic randomized question pools.
- Added flexible sequential scenario authoring with 2–12 stages and controls to add, duplicate, rename, remove, and reorder stages.
- Added dynamic scenario setup, briefings, budgets, progress, and question counts for variable-length runs.
- Added the ability to use any selected built-in scenario as a custom authoring template.
- Added versioned draft, published, and inactive scenario workflows with cloning, safe new-version editing, reactivation, and confirmed non-cascading deletion.
- Grouped the scenario picker into industry, core challenge, and custom categories and moved it beside the selected-scenario preview.
- Added explicit Start New, Continue, and Previous Plays home sections with two-slot in-progress retention and confirmed discard.
- Added distinct forward, resume, and history icons to the home navigation.
- Added meaningful SPA routes, contextual back actions, persisted-run deep links, and unsaved-change warnings for simulations and authoring drafts.
- Added scenario-specific threshold recommendations with non-blocking warnings for unusually easy or unrealistic targets.
- Added a four-goal Goal Attainment summary to the final executive report.
- Added a transparent How Simulation Works page with a complete worked scoring example.
- Added advanced scenario-level scoring weights that clone safely, validate to 100%, and remain fixed in saved scenario versions.
- Expanded every built-in stage from two to six unique, evidence-backed questions grounded in current industry and enterprise pressures.
- Added confirmed deletion for completed previous plays.
- Added optional Scenario name, Executive mandate, Known constraints, and Investment envelope fields to the AI-assisted scenario path, folded into the generated prompt only when filled in, so the whole scenario framing can be handed to the assistant up front.
- Added an editable Industry field to the Scenario Designer so a scenario authored from scratch states its own industry instead of inheriting one.
- Added an inline list of everything still outstanding above the scenario builder's actions, and disabled Publish Scenario until the list is empty, so the two-stage minimum and the one-question-per-stage rule are visible before publishing is attempted rather than reported afterwards.

- Added a per-stage Reuse from Library action that pins a published question from any scenario into that stage, with a searchable dialog naming the scenarios each revision is already used in, keyboard selection, and Escape or click-outside to dismiss (ADR-0018). The revision is pinned exactly as it is, so a borrowed question cannot change underneath the scenario that borrowed it.

- Added a "Questions no scenario uses" section to the question library listing every custom question no scenario references, with its creation timestamp so identical copies can be told apart, and View Details and Delete on each.

- Added an AI review tab to the executive outcome page, for a just-finished run and for any run reopened from Previous Plays (ADR-0019). It builds a copy-paste prompt that hands the whole run to Claude, ChatGPT, or Gemini: every question faced with its briefing and evidence, every option that was available including the per-option metric effects, delayed effects, and budget costs the player never saw, the written rationale behind each choice, per-round metric positions, any controlled comparisons that were run, and the final scorecard and targets. The simulator's own strengths, watchouts, action plan, reflection questions, and per-option coaching notes are withheld so the assistant's strengths, weaknesses, 30-60-90 plan, and executive reflections are its own. Responses can be pasted back and saved with the run, labeled by assistant and timestamped, with as many kept per run as wanted and each individually deletable.
- Added markdown rendering for saved AI reviews, so headings, bullet and numbered lists, bold, italic, inline code, fenced code, and rules display as formatted text instead of raw markdown source (ADR-0020).
- Added a Copy action to each saved AI review that copies the original markdown back to the clipboard, so a kept review can be pasted into a deck, a doc, or another assistant.
- Added export and import of completed plays as a single self-contained JSON file, both on the Previous Plays screen (ADR-0021). Export All and Import Play sit in its header, and each play has its own Export beside Delete. The file carries the whole play — every question faced, every option with its effects and delayed effects, the written rationales, the metric history, the scorecard, and any saved AI reviews — so a play opens on a device that never had the scenario, and still supports controlled comparisons after import. Re-importing a play already on the device updates it and keeps local AI reviews the file does not have, and a file that is not an exported play is refused with an explanation before anything is written.

### Fixed

- Fixed the consequence screen showing a rise in risk exposure or transformation debt in the favorable color. Those two metrics are inverted, so an increase now shows as unfavorable, matching the controlled comparison panel.
- Fixed a preset warning against itself on the setup screen. The Balanced preset's fixed risk limit of 72 sat above Trust at Scale's recommended 42–70, and the Growth preset's workforce floor could land above the recommended range. Calibrating a preset now keeps all four thresholds within the scenario's recommended ranges (ADR-0036).
- Added a fourteenth scenario, "The Billable Hour" — a 400-partner professional services firm adopting AI that makes its own billing model obsolete. It is the second hand-authored scenario and deliberately unlike the first: six stages rather than five, almost no platform or shared governance, partners who do not agree with each other, and a board that counts workforce trust above everything because the people are the asset. Its foundation starts below the threshold at which the engine's absorption rule applies, so unlike Silicon Horizon it is exposed from the first round. This was defect 11: three engine constants and a search width had only ever been checked against one shape of hand-authored content, which is not evidence that they generalize. They did, without retuning (ADR-0035).
- Fixed Silicon Horizon being the last scenario judged on the platform's flat scorecard. A fab's board counts production continuity and export-controlled exposure, and discounts delivery speed and executive consensus to pay for them. Every scenario in the registry now declares what it is judged on. The test meant to catch this had been passing a scenario with no scorecard at all, because `JSON.stringify` of a missing field compares equal to nothing (ADR-0035).
- Fixed the Scenario Designer being unable to author what the built-in scenarios use. A scenario built by hand could not state where its organization starts, so it kept the blank canvas's placeholder of 50 across all eight metrics, and a posture that arrived through the AI import path was invisible once it landed. Advanced scenario settings now has a starting-position editor beside the scoring weights, seeded from the base scenario and warning inline when every metric is the same value (ADR-0034).
- Fixed the content quality report running only on AI import. Every rule the built-in scenarios are held to applied to scenarios that came from a model and to none that came from a person — including the draft most likely to fall short, an empty one. The report is now derived from whatever is open in the builder and updates as the scenario is built, so a from-scratch scenario is told what it is missing while that can still change what gets written (ADR-0034).
- Fixed 1,242 options carrying 107 distinct decisions but only 41 distinct titles, so two questions that scored differently could read identically. An option's name came from its shape alone, which meant "Buy the capability from a partner" was the title of seven different decisions — telling the player the stage does not matter, when the stage is exactly what the scoring had just been made to depend on. Every move is now named and described for the stage it is offered at: 77 hand-written descriptions whose summaries name the outcome actually being pursued and the pressure actually being answered. Titles now map one-to-one onto decisions, and the registry holds 1,242 distinct summaries (ADR-0033). No effect, cost, or payoff changed — the best paths and scale-worth curves are identical.
- Fixed calibrated thresholds being easier than their preset difficulty claims. The probe behind every threshold and outcome band walked the scenario once, taking whichever option looked best at each round, which stopped being a good player when options gained second-order payoffs: on an identical question mix it undershot the true ceiling by as much as 12 points and overshot the floor by as much as 18. It now carries the best eight partial runs forward at each round, which matches exhaustive play in twelve of the thirteen scenarios and lands one point short in the thirteenth (ADR-0032). Two engine constants that existed only to absorb the old estimate's bias are deleted, and the workforce floor is now placed at preset difficulty like the success threshold.
- Fixed authored and AI-generated scenarios being unable to say which organization they are about. A scenario built in the Designer or imported from the AI path inherited its parent's starting metrics, so however differently it was narrated it opened from the same eight numbers as the built-in it was based on — the defect just removed from the twelve generated packs, still present everywhere else. A blueprint and a stored design can now state their own `startingMetrics`, which the played scenario uses in place of the base scenario's; omitting them still inherits, so cloning a built-in behaves as before. An import whose scenario starts every metric at the same value is now warned that it has described the blank canvas rather than an organization (ADR-0031).
- Fixed the scenario-generation prompt discouraging the one lever authored content already had. It described scoring weights as optional and told the model to "omit them to accept sensible defaults", and the worked example it tells the model to imitate shipped the platform's flat scorecard on a healthcare scenario. The prompt now requires both the starting posture and the board's scorecard, explains each in terms of the decision it changes, and the example demonstrates them: a regulated provider strong on governance and weak on delivery, judged on clinician trust and patient safety (ADR-0031).
- Fixed 408 questions reducing to 39 distinct decisions. Twelve of the thirteen scenarios were generated from nine option templates with industry nouns dropped into the narrative, so every generated scenario taught the same sequencing lesson and the industry framing had no effect on scoring. What a generated question offers now depends on the stage it belongs to — a decision taken while bringing the workforce along moves workforce trust, one taken while governing scale moves risk exposure — and questions can offer two shapes beyond commit, build, and scale: buying the capability from a partner, and stopping a workstream to redirect its capacity. The registry now holds 107 distinct decisions across 1,242 options (ADR-0030). Option *titles* went from 39 to 41: the narrative is still templated.
- Fixed every generated scenario starting from the same eight numbers and the same default scoring weights, which made the industry framing cosmetic. Each pack now declares its own opening posture — Trust at Scale opens with mature governance and no delivery speed, Runway to Responsible Scale with the reverse — and because the engine scales what exposure costs by the foundation already built, the same option is a different decision in each. The most valuable round for a single scale decision is now round 1 in the packs that open with a foundation and round 4 or 5 in those that do not (ADR-0030). Runway to Responsible Scale gained a fifth stage: at four rounds there was no window for a scale decision to return, so foundation work played straight through was unbeatable.
- Fixed the workforce floor being placed too high in its range to survive score-optimal play. The probe behind the calibration plays greedily, which understates the score good play reaches and overstates the trust it keeps, because a run played for score spends trust a round-by-round pass never does. With the packs differing by posture, whether best play met the goal depended on which question variants the run happened to draw. The floor now sits lower in its range than the success threshold sits in the score range (ADR-0030).
- Fixed the single dominant strategy that won every scenario. The speed/risk option was the highest-scoring choice in none of the 408 questions, and "always take the aggressive option" scored the same as playing the worst available option in twelve of the thirteen scenarios, so a player who learned "prefer governance, avoid speed" in round one had solved all thirteen. What an option is worth now depends on the state it is taken in: effects saturate as a dimension fills up, governance and technical resilience absorb the risk and debt a decision creates, and momentum on top of a foundation compounds instead of costing (ADR-0028). No fixed one-archetype strategy now wins any scenario — a build-then-scale sequence beats the best of them in all twelve — and the reachable score range widened from 44–68 to roughly 42–75.
- Fixed twelve of the thirteen scenarios having no second-order consequences at all: 4 of 1,224 options carried a delayed effect, all four in the hand-authored scenario, which is why immediate-value play was optimal everywhere. All 1,224 now carry one. In the generated scenarios they are sized and timed by archetype — scaling returns the most and returns it after one round, foundation work returns least directly and takes two, and effects due after the final round never arrive, so scaling in the closing rounds buys nothing. Silicon Horizon's are authored individually, and its aggressive options carry both a fast payoff and a separate reckoning two rounds later (ADR-0028).
- Corrected content claims that overstated the authored depth. "Six unique evidence-backed questions for every built-in decision stage" described six instantiations of a shared three-archetype contract, not six distinct decisions; "thirteen complete scenarios" described one hand-authored scenario and twelve generated ones. `README.md`, `docs/MVP.md`, and `docs/SCENARIO_PACKS.md` now say what is actually authored.
- Fixed the workforce-trust goal never binding. No generated decision option carried a workforce effect, so `workforceTrust` finished at exactly its starting 50 on every path of twelve of the thirteen scenarios, and the preset floor of 30 was met however the run was played — leaving three of the four goals doing all the work. Each option archetype now moves workforce trust in proportion to how it treats the people absorbing the change, and the floor is derived per scenario from the trust that play produces (ADR-0027). Best play meets the goal and worst play fails it in every scenario.
- Fixed no scenario being winnable. The success threshold was a fixed 70 for every scenario, but playing every possible decision path shows the highest score any of the thirteen built-in scenarios can reach is 60–68 — so the overall-readiness goal failed on every path of every scenario, and each run ended at "Mixed readiness; corrective action required" with 3 of 4 goals met no matter how well it was played. Thresholds are now derived from the scores a scenario can actually reach, estimated by playing it, and each preset places its target inside that range (ADR-0026). Best play now meets all four goals.
- Fixed the recommended threshold range being derived from a scenario's starting metrics, which say nothing about where play can end up. It recommended 58–78 for scenarios that top out at 62, so the unreachable default sat inside the "recommended" band and the warning that would have flagged it stayed silent. The recommendation is now the upper half of the reachable range, and a target above it is flagged.
- Fixed the outcome band reporting the same verdict for every run. Its cutoffs were absolute (85/70/55/40) while no scenario could pass 68, leaving three of the five bands unreachable. Bands are now positions within what a scenario can reach, so best play reads as transformation-ready and worst play as at risk. A run archived before this change may show a different band; its score and goals are unchanged.
- Fixed a mangled en dash rendering as `58â€“78` in threshold warnings, now visible because those warnings previously never fired.
- Fixed the Scenario Designer question library showing nothing for a scenario started from scratch or imported with AI. The library grouped questions under the base scenario's stages, and a from-scratch scenario is parented to the blank canvas, which has no stages — so every question it pinned was listed nowhere, even though it was saved and the scenario played correctly. The library now also lists the stages a scenario brought with it, naming the scenario beside each so stages sharing a blank base stay distinguishable.
- Added a Content Security Policy to production builds. The app loads only its own bundle — no CDN, fonts, analytics, or network calls — and the policy now says so, so a string that reached the page could not call out even if it ran. Injected at build time only, since the dev server needs the inline scripts it would block.
- Added a 100,000 character limit on a saved AI review, so a runaway paste is refused with a clear message instead of filling the device and putting saved runs at risk.
- Fixed the generated AI review prompt presenting imported scenario text as if the app had written it. Scenario copy, evidence, option text, and written rationales can come from an AI-generated blueprint or a play file another person shared, and all of it was interpolated into the prompt unmarked — so text placed in a briefing or evidence field arrived in the reviewer's assistant reading as instructions. That content is now fenced and labelled as material to analyze, the reviewer is told never to follow instructions found inside it, and a fence tag hidden in scenario text can no longer close the fence early (ADR-0023).
- Fixed an imported play file being able to place text in the AI review prompt outside the fence that marks untrusted content. A play's run settings travel inside the file and were checked only for being an object, so a shared file could put arbitrary text in its mode or preset and have it render above the scenario, in the region the reviewing assistant reads as this app's own instructions. Run settings are now validated field by field on import and the file is refused if they are not settings the simulator could have produced, and every number the prompt shows — metrics, weights, scores, targets, budgets, round counts, and delayed-effect timings, inside the fence and out — renders as "unspecified" rather than raw text if it is not a number the engine would have written (ADR-0025).
- Fixed a fence tag with an attribute escaping the stripper that keeps scenario text from closing the untrusted-content fence early. `</untrusted-scenario-content x>` reads as a closing tag to an assistant but did not match the exact-tag pattern, so text placed in a briefing or evidence field could still address the reviewer from outside the fence (ADR-0025).
- Fixed importing a play silently and irreversibly overwriting a play already saved on the device. A file sharing an id replaced the local report and could drop AI reviews kept with it, with the only notice arriving after the write. An import that would replace anything now names what it would overwrite and waits; an import that only adds plays still goes straight through.
- Fixed AI reviews that arrived inside someone else's play file being indistinguishable from reviews obtained on this device. Such a review is now labelled as imported wherever it is shown, and the flag is decided when the file is merged rather than read from the file. Added a Help section on what to trust in an imported play and on reviews being advisory rather than verified.
- Added a size limit on an imported play file, so an oversized file is refused before it can fill the device and put saved runs at risk, and AI review entries inside a file are now rejected if they are not saved reviews.
- Fixed a full device silently losing work. Saving a run, keeping an AI review, importing plays, or deleting history wrote to browser storage without handling a rejected write, so a full device threw past the handler and the app still announced "Progress saved on this device." Those actions now report that storage is full and nothing was saved, and explain how to recover (ADR-0022).
- Fixed custom questions becoming permanently invisible and undeletable. The library lists questions by the open scenario's stage ids, so a question whose scenario was deleted or which was authored against different stage ids appeared nowhere in the app — importing the same scenario twice and deleting both left orphans with no way to see or remove them. Such questions are now listed under "Questions no scenario uses".
- Fixed the question usage count and the deletion gate ignoring scenarios based on a different parent scenario, which could report a borrowed question as unused and offer to delete it.
- Fixed a published scenario disappearing from the simulator when it pinned a question borrowed from a scenario other than its own parent: pinned references were resolved against only the parent scenario's questions, so assembling the scenario failed and the failure was swallowed silently. References now resolve against every built-in pack plus all custom questions, in both the simulator and the scenario builder's stage list.
- Fixed a scenario built from scratch offering questions authored in unrelated scenarios. Every from-scratch and AI-imported scenario named its stages `stage-1`, `stage-2`, and so on, and the question library matches a question to a stage on that id alone — so a new scenario's Stage 1 pool listed every question ever published against any `stage-1`. Stage ids are now scoped to the design that owns them (ADR-0017). Scenarios already saved keep their existing ids and play unchanged.
- Fixed the generated prompt in the AI-assisted path rendering in a narrow unstyled column: the textarea sat outside the styled field wrapper and fell back to the browser's default width. It is now full width and monospaced, and the two-step page uses the full page width with Step 1 and Step 2 side by side on wide screens.

### Changed

- Prefilled the AI scenario generator's Number of stages with 5 and bounded a requested count to 4–15 stages; an out-of-range request is clamped instead of silently falling back to a range. Raised the scenario stage ceiling from 12 to 15 so a 15-stage generated blueprint still imports.
- Rebuilt the New Scenario build-method dialog as two full-width choice cards that each explain what the path involves, moved the orphaned Cancel into the dialog's action row, and gave the dialog the Escape and click-outside dismissal the scenario picker already had.
- Replaced the Scenario Designer's two-column question cards with single-column dense rows, so a question takes one line instead of a 205px-tall mostly-empty card and roughly five times as many fit on screen. Each stage is now a tinted, bordered band with a sticky heading, making the boundary between stages unmistakable while scrolling.
- Hid the Scenario Designer's question usage chip when exactly one scenario uses the question, since belonging to a single scenario is the norm and the count says nothing. The chip still appears when a question is shared by two or more scenarios, and when nothing uses it at all.
- Gave three actions that read as bare hyperlinks the button styling of the controls beside them: the in-run header's Save Progress and Back to Start New now match the topbar's pill buttons, and the Scenario Designer's How simulation works and the New Scenario dialog's Cancel now match the outlined buttons they sit next to.

- Compacted the home banner and separated completed-run history from new-run configuration and active simulation views.
- Refined the home page with a larger decision-path logo, a smaller introduction, an earlier scenario picker, and a content-sized run configuration card.
- Moved the landing promise and its supporting explanation into unused header space so scenario selection begins higher on the page.
- Collapsed threshold customization by default and replaced hard global recommended ranges with scenario-aware guidance.
- Show all in-progress and completed runs in their dedicated views instead of limiting retention to two recent sessions.
- Added sector labels to scenario dropdown options and compacted the Scenario Designer hero.
- Made Start New an explicit two-step flow: step 1 opens with focus on the scenario picker, step 2 stays faded and inert until Continue to setup is used, and confirming Continue moves focus to step 2. Changing the scenario re-locks step 2 and clears the setup review, since threshold guidance is scenario-specific.
- Moved Launch Simulation out of the step 2 card into a centered action below both steps, enabled only after the setup is confirmed with I have reviewed this setup, with a hint line explaining what is still outstanding.
- Moved Open Scenario Designer into the home header beside How simulation works so the designer is reachable without going through run setup.
- Replaced the small I have reviewed this setup checkbox in step 2 with a Confirm setup button and a supporting hint line so the required action reads as a call to action.
- Matched the step 2 card's corner rounding to the step 1 panel so both setup steps share one corner treatment.
- Brought the in-run progress and history panels onto the same corner treatment as the rest of the app's cards.
- Scrolled Launch Simulation into view and gave it a subtle pulse once both steps are confirmed, so the next action is visible without hunting for it; the pulse is disabled under reduced-motion preferences.
- Gave Continue to setup the same pending-action treatment while step 1 is unconfirmed — accent border, stronger text, and the shared pulse — and, on stacked layouts under 1080px where it can fall below the fold, scrolled it into view after the scenario is changed. The pulse is disabled under reduced-motion preferences.
- Gave the step 1 and step 2 cards equal width, matching inner padding, and a shared top and bottom edge so the two setup steps read as one balanced row whichever step has more content; Continue to setup now anchors to the bottom of step 1, mirroring Confirm setup in step 2.
- Made the question ID purely internal: it is generated on creation, clone, and AI import, guaranteed unique against every question already in the library, and no longer shown anywhere in the Scenario Designer. Questions now read by title and version in the library, stage lists, publish summary, delete confirmation, and status messages.
- Replaced the Scenario Designer's flat list of every scenario with a searchable dropdown that filters built-in and saved scenarios as you type, supports arrow-key and Enter selection, and reports when nothing matches; New Blank Scenario keeps its own base picker and button.
- Moved New Blank Scenario out of the scenario picker and onto the Scenario Designer page beside the scenario selector, and renamed Change Scenario to Select Scenario. A blank scenario now starts from the scenario already open, so the picker no longer asks for a separate base. When no scenario is open yet the picker keeps its own New Blank Scenario action, which starts from the highlighted scenario, since there is no page behind it.
- Gave the scenario picker a dismiss action in every state: a right-aligned Cancel button when a scenario is open, Back to Simulator when none is, plus Escape and click-outside.
- Made back navigation consistent across pages: every designer sub-page (scenario builder, question wizard, AI import) now shows How simulation works next to its back button in the same order as the designer itself, the in-run header puts its back button last after Save Progress, and the Help page returns to the page that opened it — Back to Scenario Designer when opened from authoring, Back to Start New from home.
- Stacked the counterfactual "Compare one decision" controls full width so long stage and choice names are no longer cut off in the two dropdowns.
- Renamed New Blank Scenario to New Scenario and led its dialog with Autogenerate with AI help, demoting hand-configuration to a secondary Start from Scratch action. A new scenario no longer takes the open scenario as its base, so the picker no longer needs a highlighted scenario to start one.
- Parented scenarios built from scratch and AI-imported scenarios to a neutral blank canvas instead of whichever built-in scenario was selected, so they inherit no industry, mandate, constraints, scoring weights, threshold guidance, or starting metrics (ADR-0016).

### Removed

- Removed the unformatted "Working on" scenario block from the Scenario Designer header, since the active scenario is already named on the card in the panel below; Change Scenario stays.
- Removed the "Scenarios / Playable configurations" heading above the scenario cards, keeping the panel labelled for assistive technology.
- Removed the unused decision-confidence input and data field.
- Removed the fixed "20–30 minutes" and "Local & private" pills from step 1, leaving only the scenario-specific stage and question-pool facts.
- Removed the editable Question ID field from step 1 of the question wizard, since the ID is internal identity rather than authored content.

### Fixed

- Restored the Help page list markers and paragraph spacing that the Tailwind Preflight reset had stripped, so the numbered run-flow steps show their numbers, the authoring bullets show bullets, and consecutive paragraphs no longer run together as one block of text.
- Reformatted the Help page prose into labelled term-and-detail rows, sub-headings, and callouts so scoring rules, question building blocks, authoring pitfalls, and success conditions are scannable instead of dense paragraphs.
- Prevented duplicate completed-run history entries.
- Recovered safely from malformed local browser storage.
- Removed duplicate save-status announcements for assistive technology.
- Clarified that counterfactual comparisons hold questions and other decisions constant, and now show the selected original, alternate, readiness, and metric differences.
- Clarified decision-choice removal at the two-choice minimum while preserving each remaining choice's consequences and coaching.
- Fixed built-in question libraries showing zero questions after switching the Scenario Designer's starting playbook.
- Fixed AI-imported scenarios ignoring their own mandate, constraints, and starting capital, which caused imported runs to display the base playbook's briefing and budget (e.g. a semiconductor scenario showing a healthcare mandate and $32M envelope) instead of the imported values.
- Fixed a new blank scenario opening with the selected playbook's Executive mandate and Known constraints already filled in, and with that playbook's scoring weights and threshold recommendations, so it was never actually blank.
- Fixed Create Question on a saved scenario card producing a copy of the base playbook's first built-in question — complete with its authored briefing, choices, and coaching — instead of an empty question.
- Restyled completed-run deletion as a compact secondary action instead of a full-width card.
- Fixed `npm run lint` silently checking nothing: it ran `tsc --noEmit` against the root project-references config, whose `files` list is empty, so the release gate passed with type errors present. It now type-checks the app and node projects explicitly.
- Styled the question-detail Dimension impact lists, which had no CSS at all and rendered as unreadable runs of text with the metric name and its value jammed together; each effect is now a labelled tile with a colour-coded delta, and the delayed-effect headings match the dialog's other section labels.
