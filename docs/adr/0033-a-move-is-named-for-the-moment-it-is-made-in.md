# ADR-0033: A move is named for the moment it is made in

- Status: Accepted
- Date: 2026-07-28

## Context

ADR-0030 made the generated packs offer 107 distinct decisions across 1,242
options, up from 39. It did not change how those options are described. An
option's title came from its shape alone, so the eleven shapes produced eleven
titles: "Buy the capability from a partner" named seven different decisions, and
so did each of the other ten.

That is worse than it sounds. The whole point of the stage emphasis is that the
same move is a different decision at different points in the story — bringing a
partner in to set the mandate and bringing one in to land a committed number are
not the same act, and the engine now scores them differently. A player who sees
one title for both is being told the opposite: that the stage does not matter.
The mechanics had outrun the writing, and the register recorded it as defect 12,
the highest-severity item remaining.

## Decision

Every move is named and described for the stage it is offered at.

- `MOVE_WORDING` holds a title and a summary for each of the eleven moves at
  each of the seven stages — 77 hand-written descriptions — indexed by stage
  position so the rows line up with `DEFAULT_STAGE_TITLES` and `STAGE_EMPHASIS`.
  Rows past the seventh fall back to the last, so adding a stage cannot silently
  drop a scenario's wording.
- Summaries carry `{focus}` and `{pressure}` slots filled from the scenario, so
  a description names the actual outcome being pursued and the actual pressure
  being answered rather than describing the shape in the abstract. Every
  `{focus}` slot sits after an infinitive "to", because a scenario's focus is an
  imperative verb phrase and reads as nonsense anywhere else.
- The eleven keys are named once as `MoveKey`. `OPTION_SHAPES` continues to name
  the five that additional questions choose from; the other six belong to the
  primary round and its pressure-test variant.

The registry now holds 1,242 options, 107 distinct decisions, **107 distinct
titles**, and 1,242 distinct summaries. Titles map one-to-one onto decisions.

## Consequences

The property is pinned by a test rather than by a count: no option title may
carry more than one effect vector across the whole registry. A count would drift
as content is added; the invariant does not. It also fails informatively — it
reports the offending titles and how many decisions each is covering, which is
how the defect was measured in the first place.

No effect, delayed effect, cost, tag, framework, coaching line, or action
changed. `tools/decision-structure.mts` reports the same 107 decisions, the same
best paths, and the same scale-worth curves as before, which is the check that
this was a writing change and not a balance change.

The wording table is data, and a large block of it. It sits in
`scenario-packs.ts` next to `STAGE_EMPHASIS` because the two are read together —
a row that changes what a stage rewards without changing what its options are
called reintroduces exactly the defect this closes.

What remains is that these are still eleven arcs written once and reused across
thirteen scenarios. Two scenarios at the same stage offering the same move show
the same title; only the summary differs, through the interpolated focus and
pressure. Making the *title* scenario-specific as well would mean authoring per
pack rather than generating, which is the line ADR-0030 already drew and this
decision does not move.
