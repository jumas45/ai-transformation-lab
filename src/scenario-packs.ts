import type {
  DecisionOption,
  DelayedEffect,
  MetricEffect,
  MetricKey,
  PlayableScenario,
  ScenarioRound,
  ScenarioStage,
} from "./scenario";
import {
  BLANK_BASE_SCENARIO_ID,
  blankBaseScenario,
  siliconHorizonScenario,
} from "./scenario";
import { billableHourScenario } from "./scenario-billable-hour";
import { AGENTIC_STAGE_TITLES, agenticPools } from "./scenario-agentic";
import { withMemory } from "./scenario-memory";
import { DATE_REQUESTS, stageDate } from "./scenario-deadlines";
import { PRESSURE_FACTS, STAGE_FACTS } from "./scenario-facts";
import { DEFAULT_SCORING_WEIGHTS } from "./engine";

interface StageFocus {
  focus: string;
  risk: string;
  stakeholder?: string;
  title?: string;
}

/**
 * Where an organization already stands when the scenario opens. Required rather
 * than defaulted: two packs that start from the same eight numbers play the same
 * way however differently they are narrated, and the engine's absorption and
 * compounding rules (ADR-0028) read exactly these numbers.
 */
type Posture = PlayableScenario["startingMetrics"];

/**
 * What this organization's board actually counts. Every metric starts at the
 * platform's flat 12.5; the ones an industry is judged on gain four points and
 * the ones it is not lose four, so the eight still total 100. The two lists must
 * be the same length for that to hold.
 */
function weighting(
  counts: MetricKey[],
  discounts: MetricKey[],
  shift?: { from: MetricKey; to: MetricKey; points: number },
): NonNullable<PlayableScenario["scoringWeights"]> {
  const weights = { ...DEFAULT_SCORING_WEIGHTS };
  counts.forEach((metric) => {
    weights[metric] += 4;
  });
  discounts.forEach((metric) => {
    weights[metric] -= 4;
  });
  // Keeps a repeated habit from nearly matching best play (ADR-0037).
  if (shift) {
    weights[shift.from] -= shift.points;
    weights[shift.to] += shift.points;
  }
  return weights;
}

interface ScenarioPackDefinition {
  id: string;
  title: string;
  industry: string;
  summary: string;
  mandate: string;
  context: string;
  constraints: string[];
  /** What option prices are worked out from. Not what the player may spend. */
  priceBase: number;
  /** Set only where options carry their own prices. */
  startingCapital?: number;
  posture: Posture;
  weights: NonNullable<PlayableScenario["scoringWeights"]>;
  focuses: StageFocus[];
}

/**
 * What a situation adds to an option's usual effects. Without this, laying
 * foundations was sound in every question, so a player could pass by never
 * reading one (ADR-0039). Each kind of question now makes a different habit
 * wrong, and the briefing says why.
 */
const DEADLINE_COST: MetricEffect[] = [
  { metric: "valueOutlook", delta: -17 },
  { metric: "deliveryMomentum", delta: -15 },
  { metric: "leadershipAlignment", delta: -17 },
  { metric: "riskExposure", delta: 17 },
  { metric: "governanceMaturity", delta: -3 },
  { metric: "workforceTrust", delta: -10 },
];
const DEADLINE_PARTIAL_COST: MetricEffect[] = [
  { metric: "valueOutlook", delta: -7 },
  { metric: "deliveryMomentum", delta: -4 },
  { metric: "leadershipAlignment", delta: -7 },
  { metric: "riskExposure", delta: 4 },
  { metric: "transformationDebt", delta: 4 },
  { metric: "workforceTrust", delta: -4 },
];
/** Freeing people for later does nothing for a date that is now. */
const DEADLINE_EMPTY_HANDED_COST: MetricEffect[] = [
  { metric: "valueOutlook", delta: -10 },
  { metric: "deliveryMomentum", delta: -9 },
  { metric: "leadershipAlignment", delta: -10 },
  { metric: "riskExposure", delta: 7 },
  { metric: "transformationDebt", delta: 4 },
  { metric: "workforceTrust", delta: -5 },
];
const DEADLINE_MET: MetricEffect[] = [
  { metric: "valueOutlook", delta: 6 },
  { metric: "leadershipAlignment", delta: 6 },
  { metric: "riskExposure", delta: -5 },
  { metric: "transformationDebt", delta: -4 },
  { metric: "workforceTrust", delta: 5 },
];
/** Groundwork asks for the same people the bottleneck is already short of. */
const SCARCE_PEOPLE_COST: MetricEffect[] = [
  { metric: "deliveryMomentum", delta: -6 },
  { metric: "valueOutlook", delta: -5 },
  { metric: "workforceTrust", delta: -4 },
  { metric: "leadershipAlignment", delta: -4 },
];

function addEffects(base: MetricEffect[], extra: MetricEffect[]): MetricEffect[] {
  const merged = base.map((effect) => ({ ...effect }));
  for (const effect of extra) {
    const same = merged.find((item) => item.metric === effect.metric);
    if (same) same.delta += effect.delta;
    else merged.push({ ...effect });
  }
  return merged.filter((effect) => effect.delta !== 0);
}

/** The same shapes when the shortage is people, so they read as they score. */
const SHORT_OF_PEOPLE: Partial<Record<OptionShape, MoveWording[]>> = {
  foundation: [
    {
      title: "Assign the team to write the rules",
      summary:
        "Take the few people who know the area off delivery until the ground rules are written.",
    },
    {
      title: "Pull specialists into data repair",
      summary:
        "Move the scarce specialists from current work to fixing the records everything depends on.",
    },
    {
      title: "Build the controls with delivery staff",
      summary:
        "Have the people running live work design and test the shared safeguards.",
    },
    {
      title: "Take supervisors out for training",
      summary:
        "Release the most experienced supervisors to learn and teach the new way of working.",
    },
    {
      title: "Rebuild the numbers from scratch",
      summary:
        "Ask the delivery leads to re-measure every benefit before anything more is funded.",
    },
    {
      title: "Consolidate the platforms now",
      summary:
        "Assign the core engineers to merge overlapping systems before new work begins.",
    },
    {
      title: "Clear the backlog of repairs",
      summary:
        "Give the whole team one planning cycle to remove old workarounds.",
    },
  ],
  partner: [
    {
      title: "Hire interim leaders for the start",
      summary:
        "Bring in experienced outsiders to run the first months while permanent roles are filled.",
    },
    {
      title: "Rent a specialist team for one bet",
      summary:
        "Pay an outside team to build one use while your own people stay on current work.",
    },
    {
      title: "Outsource the daily monitoring",
      summary:
        "Pay a provider to watch the systems around the clock under your rules.",
    },
    {
      title: "Bring in outside trainers",
      summary:
        "Use a training firm to coach teams so supervisors can stay on the floor.",
    },
    {
      title: "Let a supplier staff the expansion",
      summary:
        "Contract the people for the next phase and pay on agreed results.",
    },
    {
      title: "Hand routine upkeep to a provider",
      summary:
        "Contract out maintenance so in-house staff can work on new capability.",
    },
    {
      title: "Contract the final push",
      summary:
        "Hire a delivery firm to finish the remaining commitments under your sign-off.",
    },
  ],
  redirect: [
    {
      title: "Drop the lowest-value promise",
      summary:
        "Remove one commitment from the mandate and give its people to the rest.",
    },
    {
      title: "Pause two bets to staff one",
      summary:
        "Put two candidates on hold and move their people to the strongest.",
    },
    {
      title: "Switch off the least-used systems",
      summary:
        "Turn off tools with few users so the control team can cover the others.",
    },
    {
      title: "Cancel meetings and duplicate reports",
      summary:
        "Stop low-value routines and return the hours to teams learning new work.",
    },
    {
      title: "Return budget nobody can use",
      summary:
        "Hand back money that has no people behind it and protect the work that does.",
    },
    {
      title: "Merge two teams doing the same job",
      summary:
        "Combine overlapping groups and close the weaker of their two approaches.",
    },
    {
      title: "Finish two results and drop the rest",
      summary:
        "Put everyone on the two outcomes closest to done and close the others.",
    },
  ],
};

/** Rushing for a date nobody would have held them to. */
const FALSE_RUSH_COST: MetricEffect[] = [
  { metric: "valueOutlook", delta: -8 },
  { metric: "deliveryMomentum", delta: -5 },
  { metric: "leadershipAlignment", delta: -8 },
  { metric: "workforceTrust", delta: -5 },
  { metric: "riskExposure", delta: 5 },
  { metric: "transformationDebt", delta: 3 },
];
/** Taking the time that was there to be asked for. */
const TIME_TAKEN: MetricEffect[] = [
  { metric: "valueOutlook", delta: 4 },
  { metric: "deliveryMomentum", delta: 3 },
  { metric: "leadershipAlignment", delta: 3 },
  { metric: "workforceTrust", delta: 2 },
];

/** Asked, and the date moved: the time is used well and nobody is surprised. */
const DATE_MOVED: MetricEffect[] = [
  { metric: "leadershipAlignment", delta: 10 },
  { metric: "workforceTrust", delta: 8 },
  { metric: "valueOutlook", delta: 1 },
  { metric: "technicalResilience", delta: 4 },
  { metric: "governanceMaturity", delta: 4 },
  { metric: "riskExposure", delta: -4 },
  { metric: "transformationDebt", delta: -4 },
  { metric: "deliveryMomentum", delta: -2 },
];
const DATE_MOVED_PAYOFF: DelayedEffect[] = [
  {
    afterRounds: 1,
    label: "The extra time was used, so little had to be redone.",
    effects: [
      { metric: "deliveryMomentum", delta: 6 },
      { metric: "valueOutlook", delta: 5 },
      { metric: "transformationDebt", delta: -4 },
    ],
  },
];
/** Asked, and refused: the days are gone and the date still stands. */
const DATE_REFUSED: MetricEffect[] = [
  { metric: "deliveryMomentum", delta: -8 },
  { metric: "leadershipAlignment", delta: -7 },
  { metric: "valueOutlook", delta: -5 },
  { metric: "workforceTrust", delta: 1 },
  { metric: "riskExposure", delta: 5 },
  { metric: "transformationDebt", delta: 3 },
];
/** Moves the two named metrics of an answer by a few points for one scenario. */
function adjusted(effects: MetricEffect[], metrics: string[], by: number): MetricEffect[] {
  return effects.map((effect) =>
    metrics.includes(effect.metric) ? { ...effect, delta: effect.delta + by } : effect);
}
const DATE_REFUSED_COST: DelayedEffect[] = [
  {
    afterRounds: 1,
    label: "The days spent asking came out of the time to deliver.",
    effects: [
      { metric: "valueOutlook", delta: -4 },
      { metric: "transformationDebt", delta: 3 },
    ],
  },
];

interface Circumstance {
  tradeoff: string;
  coaching?: string;
  extra: MetricEffect[];
  /** What changes when the date could have moved. Shown only afterwards. */
  movable: { coaching: string; extra: MetricEffect[] };
}

const RUSHED = {
  coaching: "The date could move. Ask who set a deadline and what is lost if it slips before paying to meet it.",
  extra: FALSE_RUSH_COST,
};

const UNDER_DEADLINE: Record<OptionShape, Circumstance> = {
  foundation: {
    tradeoff: "Improves readiness, though most of it arrives after the date has passed.",
    coaching: "Groundwork is a sound instinct at the wrong moment when the decision has a date on it.",
    extra: DEADLINE_COST,
    movable: {
      coaching: "Nobody was holding you to that date, so the groundwork had time to land.",
      extra: TIME_TAKEN,
    },
  },
  bounded: {
    tradeoff: "Keeps the commitment small, and reaches few people before the date.",
    extra: DEADLINE_PARTIAL_COST,
    movable: {
      coaching: "A small commitment fits a date that can move, because it leaves room to learn first.",
      extra: [],
    },
  },
  redirect: {
    tradeoff: "Frees capacity and clears debt, but puts nothing in place before the date.",
    extra: DEADLINE_EMPTY_HANDED_COST,
    movable: {
      coaching: "Freeing capacity was affordable here, because little depended on the date.",
      extra: [],
    },
  },
  accelerate: {
    tradeoff: "Meets the date, and leaves ownership and clean-up to settle afterwards.",
    extra: DEADLINE_MET,
    movable: RUSHED,
  },
  partner: {
    tradeoff: "Meets the date with borrowed skill, but the capability stays with the partner.",
    extra: DEADLINE_MET,
    movable: RUSHED,
  },
};

const DEFAULT_STAGE_TITLES = [
  "Frame the transformation mandate",
  "Choose the first value bets",
  "Govern scale and risk",
  "Bring the workforce with you",
  "Defend the next investment",
  "Embed the operating model",
  "Prove durable enterprise value",
];

const DEFAULT_STAKEHOLDERS = [
  "CEO",
  "CFO",
  "CISO",
  "CHRO",
  "Board",
  "COO",
  "Board",
];

// What each archetype returns after the round it was chosen in. A bounded
// commitment reports back quickly and modestly. Scale returns the most, and
// returns it fast — that is why it is tempting; what it costs is the risk and
// debt it leaves behind, which only a built-up organization can absorb.
// Foundation work returns least directly and takes two rounds to arrive, so
// building it in the closing rounds buys nothing before the board reviews the
// programme.
const BOUNDED_PAYOFF: DelayedEffect[] = [
  {
    afterRounds: 1,
    label: "The bounded result becomes the reference case for the next decision.",
    effects: [
      { metric: "valueOutlook", delta: 3 },
      { metric: "leadershipAlignment", delta: 2 },
    ],
  },
];

const FOUNDATION_PAYOFF: DelayedEffect[] = [
  {
    afterRounds: 2,
    label: "Shared foundations reduce delivery friction across the portfolio.",
    effects: [
      { metric: "deliveryMomentum", delta: 7 },
      { metric: "valueOutlook", delta: 4 },
      { metric: "transformationDebt", delta: -5 },
    ],
  },
];

const SCALE_PAYOFF: DelayedEffect[] = [
  {
    afterRounds: 1,
    label: "Scaled adoption reaches more of the business than a pilot could.",
    effects: [
      { metric: "valueOutlook", delta: 13 },
      { metric: "deliveryMomentum", delta: 9 },
      { metric: "leadershipAlignment", delta: 4 },
    ],
  },
];

// Pushing on after a warning still delivers, but the warning was about something.
const IGNORED_WARNING_PAYOFF: DelayedEffect[] = [
  {
    afterRounds: 1,
    label: "Delivery continues, and part of the reported concern comes true.",
    effects: [
      { metric: "valueOutlook", delta: 6 },
      { metric: "deliveryMomentum", delta: 4 },
      { metric: "riskExposure", delta: 5 },
      { metric: "leadershipAlignment", delta: -3 },
    ],
  },
];

// Borrowing a capability pays quickly and charges late. The second entry is
// three rounds out, so buying speed in the closing rounds is genuinely cheap and
// buying it early is not — which is the opposite of how foundation work behaves.
const PARTNER_PAYOFF: DelayedEffect[] = [
  {
    afterRounds: 1,
    label: "The partner delivers what could not have been built in the time available.",
    effects: [
      { metric: "valueOutlook", delta: 6 },
      { metric: "deliveryMomentum", delta: 4 },
    ],
  },
  {
    afterRounds: 3,
    label: "Renewal terms and the roadmap now sit with someone else.",
    effects: [
      { metric: "technicalResilience", delta: -4 },
      { metric: "transformationDebt", delta: 5 },
      { metric: "leadershipAlignment", delta: -3 },
    ],
  },
];

// Stopping costs value now and returns capacity later, so it is worth taking
// only while there are rounds left for the capacity to be used in.
const REDIRECT_PAYOFF: DelayedEffect[] = [
  {
    afterRounds: 2,
    label: "The freed capacity lands on the work that was already earning.",
    effects: [
      { metric: "valueOutlook", delta: 6 },
      { metric: "deliveryMomentum", delta: 5 },
      { metric: "leadershipAlignment", delta: 2 },
    ],
  },
];

/**
 * Whether an option protects the organization or spends it. The stage a decision
 * is taken in pulls the two in opposite directions on the dimension that stage is
 * about, which is what stops the same three archetypes from being the same three
 * decisions seven times over.
 */
type Disposition = "careful" | "fast";

interface StageEmphasis {
  metric: MetricKey;
  careful: number;
  fast: number;
}

// Indexed by stage position, so the rows line up with `DEFAULT_STAGE_TITLES`:
// a decision about governing risk moves risk, and a decision about bringing the
// workforce along moves workforce trust, whichever archetype it belongs to.
//
// Four of the seven stages reward the careful option and three reward the fast
// one, which is deliberate: an emphasis that always rewarded caution would hand
// the run back to the single foundation-first strategy ADR-0028 removed. Framing
// a mandate, picking the first bets, defending the next investment, and proving
// durable value are all moments when visible delivery is what the room wants.
const STAGE_EMPHASIS: StageEmphasis[] = [
  { metric: "leadershipAlignment", careful: -2, fast: 5 },
  { metric: "valueOutlook", careful: 2, fast: 5 },
  { metric: "riskExposure", careful: -5, fast: 3 },
  { metric: "workforceTrust", careful: 3, fast: -2 },
  { metric: "valueOutlook", careful: 1, fast: 6 },
  { metric: "technicalResilience", careful: 4, fast: -4 },
  { metric: "deliveryMomentum", careful: -3, fast: 6 },
];

function withStageEmphasis(
  effects: MetricEffect[],
  stageIndex: number,
  disposition: Disposition,
): MetricEffect[] {
  const emphasis = STAGE_EMPHASIS[stageIndex];
  if (!emphasis) return effects;

  const shift = emphasis[disposition];
  const touched = effects.some((effect) => effect.metric === emphasis.metric);
  const shifted = touched
    ? effects.map((effect) =>
        effect.metric === emphasis.metric
          ? { ...effect, delta: effect.delta + shift }
          : effect,
      )
    : [...effects, { metric: emphasis.metric, delta: shift }];

  // An emphasis that exactly cancels an archetype's own effect leaves nothing to
  // record, and a zero-delta effect would still show up in the consequence log.
  return shifted.filter((effect) => effect.delta !== 0);
}

/**
 * The eleven moves a generated question can offer. Three belong to the primary
 * round, three to its pressure-test variant, and five to the additional
 * questions; `OPTION_SHAPES` names that last group again as the subset a
 * question profile chooses from.
 */
type MoveKey =
  | "pilot"
  | "build"
  | "scale"
  | "recalibrate"
  | "pause"
  | "push"
  | "bounded"
  | "foundation"
  | "accelerate"
  | "partner"
  | "redirect";

interface MoveWording {
  title: string;
    summary: string;
}

/**
 * What each move is called, and reads as, at each stage. Indexed by stage
 * position like `STAGE_EMPHASIS`, and for the same reason: the same move
 * changes different metrics at different points in the story, so it is a
 * different decision and has to read like one. Buying a partner in to set the
 * mandate and buying one in to land a committed number are not the same act,
 * and a player who sees one title for both learns that the stage does not
 * matter — which is exactly what the emphasis table makes false.
 *
 * Rows past the seventh fall back to the last, so a scenario may add stages
 * without silently losing its wording.
 */
const MOVE_WORDING: Record<MoveKey, MoveWording[]> = {
  pilot: [
    {
      title: "Commit to one outcome first",
      summary:
        "Name one result, one accountable owner and a review date, and widen the mandate only if it lands.",
    },
    {
      title: "Back one bet with a gate",
      summary:
        "Fund the strongest candidate properly, baseline it before work starts and agree what result would stop it.",
    },
    {
      title: "Control the riskiest use first",
      summary:
        "Write tight controls for the one use with the most exposure, then reuse what proves workable.",
    },
    {
      title: "Redesign one team's work together",
      summary:
        "Change how one team works, with its agreement, and publish what happened to quality and workload.",
    },
    {
      title: "Ask for the next tranche only",
      summary:
        "Request funding for the proven result and set the evidence that would justify the rest.",
    },
    {
      title: "Make one practice permanent",
      summary:
        "Give the strongest practice an owner, a budget line and a review cadence before adding others.",
    },
    {
      title: "Report one audited result",
      summary:
        "Publish a single measure that finance has checked, with an owner who answers for it.",
    },
  ],
  build: [
    {
      title: "Settle decision rights first",
      summary:
        "Agree who funds, approves, stops and answers for outcomes before committing delivery teams.",
    },
    {
      title: "Fix the data the first bet needs",
      summary:
        "Spend the first quarter on ownership, quality and access for that data, then start delivery.",
    },
    {
      title: "Build shared review and monitoring",
      summary:
        "Create one intake, testing and monitoring path that every later use inherits.",
    },
    {
      title: "Fund skills ahead of rollout",
      summary:
        "Give affected teams training time and a say in the design before tools arrive.",
    },
    {
      title: "Instrument before asking for more",
      summary:
        "Put baselines and attribution in place and return with measured results next quarter.",
    },
    {
      title: "Wire it into planning and budgets",
      summary:
        "Move ownership into the annual plan and performance reviews so it outlasts its sponsor.",
    },
    {
      title: "Retire what the new way replaces",
      summary:
        "Decommission old systems and workarounds so the saving shows in the budget.",
    },
  ],
  scale: [
    {
      title: "Launch in every function now",
      summary:
        "Use executive attention to start everywhere at once, with each function choosing its own approach.",
    },
    {
      title: "Fund the whole portfolio",
      summary:
        "Back every credible bet for two quarters and let measured results decide which survive.",
    },
    {
      title: "Let business units set controls",
      summary:
        "Give unit leaders authority over controls because they know the work, and review outcomes quarterly.",
    },
    {
      title: "Roll out to all teams on one date",
      summary:
        "Avoid a two-speed organization by moving everyone together, with a help line for problems.",
    },
    {
      title: "Request the full multi-year sum",
      summary:
        "Secure all the funding while support is high so teams can hire and plan beyond one quarter.",
    },
    {
      title: "Require one operating pattern",
      summary:
        "Put every function on the same process now to end duplication, accepting local disruption.",
    },
    {
      title: "Commit the full benefit publicly",
      summary:
        "State the whole projected value as a target to hold the organization to delivering it.",
    },
  ],
  recalibrate: [
    {
      title: "Keep the goal, add checkpoints",
      summary:
        "Hold the direction and tie it to tighter outcome and risk reviews than first planned.",
    },
    {
      title: "Release funding in smaller steps",
      summary:
        "Continue the work and unlock each increment only against a measured result.",
    },
    {
      title: "Add a control where it failed",
      summary:
        "Keep the service running and put a specific check at the point the new evidence exposed.",
    },
    {
      title: "Slow the rollout and add support",
      summary:
        "Extend the timeline so affected teams can absorb the change without dropping it.",
    },
    {
      title: "Restate the case, then ask again",
      summary:
        "Revise the forecast against actual results and take the lower number forward.",
    },
    {
      title: "Raise the bar, keep the practice",
      summary:
        "Keep what is embedded and set a stricter standard with a named reviewer.",
    },
    {
      title: "Say what is proven and what is not",
      summary:
        "Report measured value separately from forecast and explain the gap.",
    },
  ],
  pause: [
    {
      title: "Stop until success is defined",
      summary:
        "Hold delivery for a short period until the executive team agrees outcome, owner and measure.",
    },
    {
      title: "Test the premise independently",
      summary:
        "Suspend the bet while a separate team checks whether the core assumption holds.",
    },
    {
      title: "Halt expansion until the fix is verified",
      summary:
        "Stop adding uses until the gap has been closed and someone independent has tested it.",
    },
    {
      title: "Pause and hear the affected teams",
      summary:
        "Stop the rollout for a structured listening round before changing the plan.",
    },
    {
      title: "Withdraw the request and gather evidence",
      summary:
        "Pull the funding ask rather than defend numbers the data does not yet support.",
    },
    {
      title: "Freeze the pattern before it spreads",
      summary:
        "Stop embedding this way of working until it is tested where it can still be changed.",
    },
    {
      title: "Audit before publishing",
      summary:
        "Hold the claim until an independent review checks baseline and attribution.",
    },
  ],
  push: [
    {
      title: "Keep the mandate and adapt in delivery",
      summary:
        "Avoid reopening a settled decision and trust teams to handle the new concern as they work.",
    },
    {
      title: "Keep the date and fix in flight",
      summary:
        "Protect the momentum and customer commitments while correcting problems as they are found.",
    },
    {
      title: "Accept the exposure for one quarter",
      summary:
        "Record the risk with a named executive and keep expanding, because delay has its own cost.",
    },
    {
      title: "Hold the schedule and coach managers",
      summary:
        "Keep the rollout date so the change does not drift, and ask managers to handle concerns.",
    },
    {
      title: "Defend the original case",
      summary:
        "Argue that one setback does not change the multi-year economics and ask for the plan as written.",
    },
    {
      title: "Enforce the standard and log exceptions",
      summary:
        "Keep the single operating pattern and handle exceptions after adoption.",
    },
    {
      title: "Publish the forecast with caveats",
      summary:
        "Report the projected value now, footnote the uncertainty and true it up next cycle.",
    },
  ],
  bounded: [
    {
      title: "Commit to a first result only",
      summary:
        "Take one owner, a baseline and a test date, and leave the wider plan open.",
    },
    {
      title: "Fence the bet with a stop rule",
      summary:
        "Proceed on a defined scope with limits and a stop condition agreed in advance.",
    },
    {
      title: "Approve with limits and a reviewer",
      summary:
        "Let the work continue inside stated boundaries, watched by a named person.",
    },
    {
      title: "Trial with a volunteer group",
      summary:
        "Run the change with one team that opted in and publish what it cost them.",
    },
    {
      title: "Fund the next step only",
      summary:
        "Release one increment against a measured result rather than the full request.",
    },
    {
      title: "Standardize only what is settled",
      summary:
        "Fix the practices that already work and leave the contested ones open.",
    },
    {
      title: "Claim only what survives audit",
      summary:
        "Commit to the verified value and label the remainder as forecast.",
    },
  ],
  foundation: [
    {
      title: "Settle ownership before spending",
      summary:
        "Use the first increment to agree decision rights and name an accountable executive.",
    },
    {
      title: "Repair the underlying capability",
      summary:
        "Fix the data, platform or skill gap this depends on before going further.",
    },
    {
      title: "Build the safeguard before scaling",
      summary:
        "Stand up testing, monitoring and a way to switch off before adding reach.",
    },
    {
      title: "Give teams time and training",
      summary:
        "Protect hours and support for the people who have to make the change work.",
    },
    {
      title: "Measure first, argue later",
      summary:
        "Put baselines in place so the next decision rests on observed results.",
    },
    {
      title: "Fix the operating model",
      summary:
        "Address the structural cause, such as ownership or incentives, rather than the single incident.",
    },
    {
      title: "Pay down the shortcuts",
      summary:
        "Spend this increment clearing the manual fixes and debt that delivery built up.",
    },
  ],
  accelerate: [
    {
      title: "Announce the ambition now",
      summary:
        "Commit publicly to force priorities into line and work out the operating detail in flight.",
    },
    {
      title: "Take the market window",
      summary:
        "Deploy at full size now, staff a rapid-response team and fix failures as users report them.",
    },
    {
      title: "Expand on current controls",
      summary:
        "Treat existing policies as good enough, scale now and strengthen them from real usage.",
    },
    {
      title: "Ship on schedule, support after",
      summary:
        "Deliver the date the business was promised and put extra help on the ground afterwards.",
    },
    {
      title: "Ask big while support is high",
      summary:
        "Request the larger budget now because a second chance may not come this year.",
    },
    {
      title: "Switch everyone over at once",
      summary:
        "End the cost of running two ways of working by moving the whole organization together.",
    },
    {
      title: "Book the benefit into budgets",
      summary:
        "Put the savings or revenue into targets now so leaders have to deliver it.",
    },
  ],
  partner: [
    {
      title: "Bring in a firm to shape it",
      summary:
        "Use outside experience to set the plan in weeks, with your people shadowing.",
    },
    {
      title: "Buy the capability from a specialist",
      summary:
        "Have a partner deliver the first result, with data rights and exit terms agreed.",
    },
    {
      title: "Contract assurance out",
      summary:
        "Use a specialist to test and monitor while internal skills are built.",
    },
    {
      title: "Add partner capacity for the rollout",
      summary:
        "Borrow people to support teams through the change and hand over on a set date.",
    },
    {
      title: "Commission an external assessment",
      summary:
        "Pay for an independent view of value and risk to support the request.",
    },
    {
      title: "Adopt a vendor operating model",
      summary:
        "Take a proven supplier's process and tooling instead of designing your own.",
    },
    {
      title: "Have the partner close the gap",
      summary:
        "Contract the remaining delivery so the committed result lands on time.",
    },
  ],
  redirect: [
    {
      title: "Cut the mandate to funded work",
      summary:
        "Drop ambitions with no owner or budget and concentrate people on the rest.",
    },
    {
      title: "Stop weak bets and concentrate",
      summary:
        "Close initiatives without evidence and move their people to the one that has it.",
    },
    {
      title: "Retire uses you cannot oversee",
      summary:
        "Switch off what no current control can cover and reuse the capacity.",
    },
    {
      title: "Cancel a competing program",
      summary:
        "Remove one other change so affected teams face a single priority.",
    },
    {
      title: "Move money to the proven case",
      summary:
        "Cancel the request that cannot be evidenced and fund the one that can.",
    },
    {
      title: "Decommission the old process",
      summary:
        "Stop running both ways of working and reassign the effort.",
    },
    {
      title: "Close workstreams with no benefit",
      summary:
        "End work whose value has not appeared and redirect it to what measurably works.",
    },
  ],
};

function moveWording(
  move: MoveKey,
  stageIndex: number,
): MoveWording {
  const rows = MOVE_WORDING[move];
  return rows[stageIndex] ?? rows[rows.length - 1];
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function stageDefinitions(focuses: StageFocus[]): ScenarioStage[] {
  return focuses.map((focus, index) => ({
    id: `stage-${index + 1}-${slug(focus.title ?? DEFAULT_STAGE_TITLES[index])}`,
    title: focus.title ?? DEFAULT_STAGE_TITLES[index],
  }));
}

function option(
  id: string,
  title: string,
  summary: string,
  tradeoff: string,
  budgetCost: number,
  effects: DecisionOption["effects"],
  tags: string[],
  framework: string,
  coaching: string,
  action: string,
  delayedEffects: DelayedEffect[],
): DecisionOption {
  return {
    id,
    title,
    summary,
    tradeoff,
    budgetCost,
    effects,
    delayedEffects,
    tags,
    framework,
    coaching,
    action,
  };
}

/**
 * A run at everyday prices costs about 3% of the price base a stage. At this
 * share a careful player rarely feels it and one who buys the most expensive
 * answer every time runs short (ADR-0043).
 */
const BUDGET_PER_STAGE = 0.034;

const budgetFor = ({ priceBase, focuses }: ScenarioPackDefinition) =>
  Math.round((priceBase * BUDGET_PER_STAGE * focuses.length) / 100_000) * 100_000;

/** Hand-written scenarios priced their added questions from these amounts. */
const AUTHORED_PRICE_BASES: Record<string, number> = {
  "silicon-horizon": 45_000_000,
  "professional-services-billable-hour": 12_000_000,
};

const priceBaseFor = (scenario: PlayableScenario) =>
  AUTHORED_PRICE_BASES[scenario.id] ??
  [...industryDefinitions, ...coreDefinitions].find(({ id }) => id === scenario.id)
    ?.priceBase ??
  scenario.startingCapital;

function makeQuestion(
  definition: ScenarioPackDefinition,
  stage: ScenarioStage,
  focus: StageFocus,
  index: number,
  variant: boolean,
): ScenarioRound {
  const prefix = `${definition.id}-${stage.id}${variant ? "-pressure-test" : ""}`;
  const investment = Math.max(
    250_000,
    Math.round(definition.priceBase * (variant ? 0.035 : 0.05)),
  );
  const stakeholder =
    focus.stakeholder ?? DEFAULT_STAKEHOLDERS[index] ?? "Executive Council";
  const [upside, exposure] = STAGE_FACTS[definition.id][index];
  const changedSignal = variant
    ? `New evidence has increased concern about ${focus.risk}. ${exposure}`
    : `${upside} ${exposure}`;
  const wording = (move: MoveKey) =>
    moveWording(move, index);

  return {
    id: prefix,
    sequence: index + 1,
    title: variant ? `${stage.title}: pressure test` : stage.title,
    decision: focus.focus.startsWith("decide ")
      ? `D${focus.focus.slice(1)}.`
      : `Decide how to ${focus.focus}.`,
    tension: `Measurable progress versus ${focus.risk}`,
    stakeholder,
    briefing: `${definition.context} ${changedSignal}`,
    evidence: [
      {
        id: `${prefix}-evidence-outcome`,
        type: "operations",
        title: "Outcome signal",
        summary: `The case to ${focus.focus}.`,
        detail: upside,
      },
      {
        id: `${prefix}-evidence-risk`,
        type: "risk",
        title: "Readiness and risk review",
        summary: `The main exposure is ${focus.risk}.`,
        detail: exposure,
      },
    ],
    options: variant
      ? [
          option(
            `${prefix}-recalibrate`,
            wording("recalibrate").title,
            wording("recalibrate").summary,
            "Preserves momentum, but part of the exposure behind the new concern stays open.",
            investment,
            withStageEmphasis(
              [
                { metric: "valueOutlook", delta: 1 },
                { metric: "governanceMaturity", delta: -4 },
                { metric: "riskExposure", delta: 9 },
                { metric: "deliveryMomentum", delta: 2 },
                { metric: "transformationDebt", delta: 4 },
                { metric: "workforceTrust", delta: -2 },
              ],
              index,
              "careful",
            ),
            ["balanced", "governance", "value"],
            "Outcome-based portfolio governance",
            "Changed evidence should change gates and funding without automatically ending a valuable initiative.",
            `Define an owner, baseline, stop condition, and risk threshold for ${focus.focus}.`,
            BOUNDED_PAYOFF,
          ),
          option(
            `${prefix}-pause`,
            wording("pause").title,
            wording("pause").summary,
            "Reduces immediate exposure but delays learning and value.",
            Math.round(investment * 0.45),
            withStageEmphasis(
              [
                { metric: "riskExposure", delta: -10 },
                { metric: "technicalResilience", delta: 6 },
                { metric: "deliveryMomentum", delta: -7 },
                { metric: "valueOutlook", delta: -3 },
                { metric: "leadershipAlignment", delta: 4 },
              ],
              index,
              "careful",
            ),
            ["control", "foundation", "delay"],
            "Assurance and operational readiness",
            "A pause is useful when it has a clear question, owner, and exit criterion rather than becoming indefinite delay.",
            `Complete a time-boxed assurance review focused on ${focus.risk}.`,
            FOUNDATION_PAYOFF,
          ),
          option(
            `${prefix}-push`,
            wording("push").title,
            wording("push").summary,
            "Protects speed while accepting compounding risk and the strain on the teams absorbing it.",
            Math.round(investment * 0.7),
            withStageEmphasis(
              [
                { metric: "deliveryMomentum", delta: 11 },
                { metric: "valueOutlook", delta: 9 },
                { metric: "riskExposure", delta: 17 },
                { metric: "transformationDebt", delta: 11 },
                { metric: "leadershipAlignment", delta: -9 },
                { metric: "workforceTrust", delta: -9 },
              ],
              index,
              "fast",
            ),
            ["speed", "decentralize", "risk"],
            "Risk-informed transformation leadership",
            "Speed without changed controls can turn a known concern into avoidable transformation debt.",
            `Document the accepted exposure to ${focus.risk} and assign executive accountability.`,
            IGNORED_WARNING_PAYOFF,
          ),
        ]
      : [
          option(
            `${prefix}-bounded`,
            wording("pilot").title,
            wording("pilot").summary,
            "Creates credible learning but limits reach and leaves bespoke work to consolidate later.",
            investment,
            withStageEmphasis(
              [
                { metric: "valueOutlook", delta: 9 },
                { metric: "deliveryMomentum", delta: 5 },
                { metric: "leadershipAlignment", delta: 5 },
                { metric: "riskExposure", delta: 2 },
                { metric: "transformationDebt", delta: 4 },
                { metric: "workforceTrust", delta: 2 },
              ],
              index,
              "careful",
            ),
            ["balanced", "value", "focus"],
            "Value realization and portfolio discipline",
            "A bounded pilot is strongest when its owner, outcome measure, and scale decision are explicit.",
            `Baseline the outcome and establish a 90-day scale decision for ${focus.focus}.`,
            BOUNDED_PAYOFF,
          ),
          option(
            `${prefix}-foundation`,
            wording("build").title,
            wording("build").summary,
            "Improves durability while delaying visible benefits.",
            Math.round(investment * 0.8),
            withStageEmphasis(
              [
                { metric: "governanceMaturity", delta: 9 },
                { metric: "technicalResilience", delta: 8 },
                { metric: "transformationDebt", delta: -6 },
                { metric: "deliveryMomentum", delta: -8 },
                { metric: "valueOutlook", delta: -5 },
                { metric: "leadershipAlignment", delta: -4 },
                { metric: "workforceTrust", delta: 1 },
              ],
              index,
              "careful",
            ),
            ["foundation", "governance", "resilience"],
            "Enterprise readiness and responsible AI",
            "Foundations create leverage when they are tied to a near-term use case instead of becoming an open-ended program.",
            `Fund only the shared capabilities required to safely deliver ${focus.focus}.`,
            FOUNDATION_PAYOFF,
          ),
          option(
            `${prefix}-scale`,
            wording("scale").title,
            wording("scale").summary,
            "Maximizes reach but increases fragmentation, control debt, and change fatigue.",
            Math.round(investment * 1.35),
            withStageEmphasis(
              [
                { metric: "deliveryMomentum", delta: 12 },
                { metric: "valueOutlook", delta: 11 },
                { metric: "riskExposure", delta: 12 },
                { metric: "transformationDebt", delta: 12 },
                { metric: "leadershipAlignment", delta: -3 },
                { metric: "workforceTrust", delta: -5 },
              ],
              index,
              "fast",
            ),
            ["speed", "scale", "risk"],
            "Federated transformation governance",
            "Distributed execution needs common outcome definitions, minimum controls, and transparent dependency ownership.",
            `Publish minimum standards and a common scorecard for ${focus.focus}.`,
            SCALE_PAYOFF,
          ),
        ],
  };
}

function scenarioFrame(definition: ScenarioPackDefinition): PlayableScenario {
  const stages = stageDefinitions(definition.focuses);
  return {
    id: definition.id,
    version: "1.0.0",
    title: definition.title,
    industry: definition.industry,
    summary: definition.summary,
    mandate: definition.mandate,
    constraints: definition.constraints,
    stages,
    maxTurns: stages.length,
    apPerTurn: 1,
    startingCapital: definition.startingCapital ?? budgetFor(definition),
    startingMetrics: definition.posture,
    scoringWeights: definition.weights,
    rounds: [],
    roundVariants: {},
  };
}

function createScenarioPack(
  definition: ScenarioPackDefinition,
): PlayableScenario {
  const stages = stageDefinitions(definition.focuses);
  const rounds = stages.map((stage, index) =>
    makeQuestion(definition, stage, definition.focuses[index], index, false),
  );
  const roundVariants = Object.fromEntries(
    stages.map((stage, index) => [
      stage.id,
      [
        makeQuestion(
          definition,
          stage,
          definition.focuses[index],
          index,
          true,
        ),
      ],
    ]),
  );

  return { ...scenarioFrame(definition), rounds, roundVariants };
}

const CURRENT_SCENARIO_PRESSURES: Record<string, string[]> = {
  "professional-services-billable-hour": [
    "large clients are asking for fee reductions that reflect AI-assisted work",
    "client audits are finding draft work in tools the firm never approved",
    "drafting tools are cutting the junior hours that both revenue and training depend on",
    "competitors are offering fixed fees for work the firm still bills by the hour",
  ],
  "silicon-horizon": [
    "export-control changes are narrowing where advanced models, tools, and manufacturing data may be shared",
    "AI infrastructure demand is reshaping high-bandwidth-memory capacity and customer allocation priorities",
    "equipment and supplier integrations are increasing exposure of process recipes and other sensitive intellectual property",
    "scarce process engineers, data specialists, and maintenance experts are becoming a constraint on production-grade AI",
  ],
  "saas-ai-scale": [
    "inference cost and model-provider pricing are putting pressure on gross margin",
    "enterprise buyers now expect measurable evaluation, auditability, and tenant-data protections before expansion",
    "rapid model deprecations and provider changes are testing portability and product reliability",
    "customers are adopting a small number of high-value workflows while ignoring many newly released AI features",
  ],
  "financial-services-governance": [
    "third-party and embedded models are expanding faster than the bank's model inventory and oversight",
    "AI-enabled fraud and synthetic identities are changing loss patterns and investigation demand",
    "fairness, explainability, and adverse-action obligations require evidence at the level of individual decisions",
    "legacy data lineage and fragmented customer records are limiting reliable monitoring",
  ],
  "healthcare-clinical-adoption": [
    "post-deployment model performance can vary across sites, populations, devices, and changing clinical practice",
    "clinician burnout makes workflow burden and alert fatigue decisive adoption risks",
    "external model services create new protected-health-information and vendor-governance dependencies",
    "uneven access and representation can turn average performance into inequitable patient outcomes",
  ],
  "manufacturing-intelligent-operations": [
    "connected AI services are expanding the cyber boundary between enterprise IT and operational technology",
    "sensor drift and inconsistent maintenance records are weakening predictive accuracy",
    "supplier volatility and long lead times are changing the economics of spare-parts and production planning",
    "retirements and labor shortages are increasing dependence on frontline tacit knowledge",
  ],
  "government-responsible-services": [
    "AI procurement increasingly requires transparency about vendors, data, models, and subcontractors",
    "residents need understandable notice, human review, and appeal paths for consequential services",
    "digital accessibility and language access remain uneven across automated service channels",
    "public-record, retention, and disclosure duties complicate use of generated content and conversational systems",
  ],
  "retail-margin-growth": [
    "automated pricing and personalization are increasing scrutiny of fairness and customer treatment",
    "consent expectations and signal loss are reducing access to dependable customer-level data",
    "weather, promotion, and channel volatility are reducing the life of demand forecasts",
    "frontline teams are overwhelmed by recommendations that do not fit store conditions",
  ],
  "energy-resilient-operations": [
    "rapid data-center load growth is changing demand forecasts and grid investment assumptions",
    "critical-infrastructure attackers are targeting connected operational and vendor systems",
    "extreme weather is creating operating conditions outside historical model experience",
    "experienced operators and field specialists are retiring faster than expertise is transferred",
  ],
  "startup-ai-native-growth": [
    "model and inference costs are changing faster than contracted customer pricing",
    "dependence on one model provider creates roadmap, availability, and negotiating risk",
    "enterprise prospects require security and reliability evidence before signing larger contracts",
    "design-partner requests are pulling the product toward custom work that may not repeat",
  ],
  "shadow-ai-crisis": [
    "new browser tools and embedded assistants are making the unapproved-tool inventory obsolete quickly",
    "employees are pasting sensitive data into services with unclear retention and training terms",
    "high employee demand shows that prohibition alone will not remove the productivity need",
    "managers are applying inconsistent local rules because the approved path remains unclear",
  ],
  "cost-cutting-mandate": [
    "business cases are counting forecast productivity as realized cash savings without a verified baseline",
    "automation is shifting work into exceptions and service recovery rather than removing it",
    "workforce anxiety is reducing knowledge sharing precisely when process redesign needs it most",
    "vendor and inference charges are eroding savings after pilots move into sustained use",
  ],
  "innovation-first": [
    "the experiment portfolio is growing faster than teams can close, compare, or stop pilots",
    "customer enthusiasm is not yet translating into willingness to pay or sustained behavior change",
    "high-risk and low-risk experiments are moving through the same control process",
    "scarce specialists are split across demonstrations instead of reusable capabilities",
  ],
  "legacy-transformation": [
    "new AI platforms are duplicating existing integration, identity, and data capabilities",
    "poor data ownership is making modernization teams repair the same quality issues repeatedly",
    "regional autonomy is producing incompatible local patterns and exceptions",
    "legacy retirement savings remain theoretical because business owners are not funded or accountable for migration",
  ],
};

/**
 * Which three moves a question puts on the table. Not every decision is a choice
 * between committing, building, and scaling: a bottleneck can be answered by
 * buying capability or by stopping something, and offering the same three shapes
 * at every question is what made the packs teach one lesson thirteen times.
 */
type OptionShape =
  | "bounded"
  | "foundation"
  | "accelerate"
  | "partner"
  | "redirect";

const ADDITIONAL_QUESTION_PROFILES = [
  {
    id: "evidence",
    title: "Challenge the evidence",
    decision:
      "Decide whether the available evidence is strong enough to commit.",
    evidenceTitle: "Measurement review",
    framework: "Evidence-based value realization",
    dated: true,
    shapes: ["bounded", "foundation", "accelerate"],
  },
  {
    id: "external-shift",
    title: "Respond to a changed environment",
    decision:
      "Adjust the plan after an external pressure changes the original assumptions.",
    evidenceTitle: "External pressure scan",
    framework: "Adaptive portfolio governance",
    dated: true,
    shapes: ["bounded", "foundation", "partner"],
  },
  {
    id: "capacity",
    title: "Resolve the delivery bottleneck",
    decision:
      "Allocate scarce people and platform capacity without losing the intended outcome.",
    evidenceTitle: "Capacity and dependency review",
    framework: "Operating-model readiness",
    dated: false,
    shapes: ["redirect", "foundation", "partner"],
  },
  {
    id: "accountability",
    title: "Set ownership before scaling",
    decision:
      "Choose who owns the outcome, controls, and follow-through before the next commitment.",
    evidenceTitle: "Accountability review",
    framework: "Decision rights and accountable AI",
    dated: true,
    shapes: ["redirect", "foundation", "accelerate"],
  },
] satisfies {
  id: string;
  title: string;
  decision: string;
  evidenceTitle: string;
  framework: string;
  /** Whether the stage's deadline applies to this question. */
  dated: boolean;
  shapes: OptionShape[];
}[];

interface OptionContext {
  prefix: string;
  investment: number;
  stageIndex: number;
  pressure: string;
  baseRound: ScenarioRound;
  framework: string;
  profileId: string;
}

function shapeWording(context: OptionContext, move: MoveKey): MoveWording {
  return moveWording(move, context.stageIndex);
}

const OPTION_SHAPES: Record<
  OptionShape,
  (context: OptionContext) => DecisionOption
> = {
  bounded: (context) =>
    option(
      `${context.prefix}-bounded`,
      shapeWording(context, "bounded").title,
      shapeWording(context, "bounded").summary,
      "Preserves learning while limiting reach, and leaves a one-off to fold in later.",
      context.investment,
      withStageEmphasis(
        [
          { metric: "valueOutlook", delta: 5 },
          { metric: "deliveryMomentum", delta: 4 },
          { metric: "governanceMaturity", delta: 3 },
          { metric: "riskExposure", delta: -2 },
          { metric: "transformationDebt", delta: 4 },
          { metric: "workforceTrust", delta: 2 },
        ],
        context.stageIndex,
        "careful",
      ),
      ["evidence", "bounded", context.profileId],
      context.framework,
      "A bounded commitment converts uncertainty into managed learning when its measure and next decision are explicit.",
      `Name the owner, baseline, and next-stage decision criterion for ${context.baseRound.title.toLowerCase()}.`,
      BOUNDED_PAYOFF,
    ),
  foundation: (context) =>
    option(
      `${context.prefix}-foundation`,
      shapeWording(context, "foundation").title,
      shapeWording(context, "foundation").summary,
      "Improves readiness but delays visible outcome delivery.",
      Math.round(context.investment * 0.8),
      withStageEmphasis(
        [
          { metric: "technicalResilience", delta: 7 },
          { metric: "governanceMaturity", delta: 6 },
          { metric: "transformationDebt", delta: -5 },
          { metric: "deliveryMomentum", delta: -4 },
          { metric: "workforceTrust", delta: 1 },
        ],
        context.stageIndex,
        "careful",
      ),
      ["foundation", "readiness", context.profileId],
      context.framework,
      "Foundation work is valuable when it removes a named constraint for a real outcome rather than expanding platform scope.",
      `Time-box remediation of the dependency created by ${context.pressure}.`,
      FOUNDATION_PAYOFF,
    ),
  accelerate: (context) =>
    option(
      `${context.prefix}-accelerate`,
      shapeWording(context, "accelerate").title,
      shapeWording(context, "accelerate").summary,
      "Protects short-term speed but makes ownership, future remediation, and workforce confidence harder.",
      Math.round(context.investment * 1.15),
      withStageEmphasis(
        [
          { metric: "deliveryMomentum", delta: 11 },
          { metric: "valueOutlook", delta: 9 },
          { metric: "riskExposure", delta: 12 },
          { metric: "transformationDebt", delta: 11 },
          { metric: "leadershipAlignment", delta: -3 },
          { metric: "workforceTrust", delta: -5 },
        ],
        context.stageIndex,
        "fast",
      ),
      ["speed", "accepted-risk", context.profileId],
      context.framework,
      "Acceleration is a conscious risk decision only when the exposure, accountable executive, and recovery path are visible.",
      `Record executive acceptance of the exposure created by ${context.pressure}.`,
      SCALE_PAYOFF,
    ),
  partner: (context) =>
    option(
      `${context.prefix}-partner`,
      shapeWording(context, "partner").title,
      shapeWording(context, "partner").summary,
      "Buys speed and moves delivery risk outward, but the capability, and the leverage, stay with the partner.",
      Math.round(context.investment * 1.4),
      withStageEmphasis(
        [
          { metric: "deliveryMomentum", delta: 9 },
          { metric: "valueOutlook", delta: 7 },
          { metric: "riskExposure", delta: -2 },
          { metric: "technicalResilience", delta: -5 },
          { metric: "transformationDebt", delta: 8 },
          { metric: "workforceTrust", delta: -2 },
        ],
        context.stageIndex,
        "fast",
      ),
      ["speed", "partner", context.profileId],
      context.framework,
      "Buying a capability is a good answer to a deadline and a poor answer to a dependency; what separates the two is whether the exit and the knowledge transfer were agreed at the start.",
      "Set exit terms, data rights, and a knowledge-transfer plan before the partner becomes load-bearing.",
      PARTNER_PAYOFF,
    ),
  redirect: (context) =>
    option(
      `${context.prefix}-redirect`,
      shapeWording(context, "redirect").title,
      shapeWording(context, "redirect").summary,
      "Recovers capacity and clears debt at the cost of the value the workstream was carrying.",
      Math.round(context.investment * 0.35),
      withStageEmphasis(
        [
          { metric: "transformationDebt", delta: -10 },
          { metric: "riskExposure", delta: -8 },
          { metric: "leadershipAlignment", delta: 4 },
          { metric: "governanceMaturity", delta: 4 },
          { metric: "deliveryMomentum", delta: -6 },
          { metric: "valueOutlook", delta: -5 },
          { metric: "workforceTrust", delta: 2 },
        ],
        context.stageIndex,
        "careful",
      ),
      ["stop", "reallocate", context.profileId],
      context.framework,
      "Stopping is a decision like any other: it is credible when the criterion was agreed in advance and corrosive when it reads as a verdict on the team.",
      "Name what the freed capacity moves to, and what evidence would have kept the workstream open.",
      REDIRECT_PAYOFF,
    ),
};

/**
 * Going back to whoever set the date (ADR-0046). The wording is the
 * same for both kinds of date, so only the evidence says which answer to expect.
 */
function askToMove(
  context: OptionContext,
  scenarioId: string,
  movable: boolean,
): DecisionOption[] {
  const request = DATE_REQUESTS[scenarioId];
  if (!request) return [];
  const yes = adjusted(
    DATE_MOVED, ["leadershipAlignment", "workforceTrust"], request.yesGain ?? 0);
  const no = adjusted(
    DATE_REFUSED, ["workforceTrust"], -(request.rushCost ?? 0));
  return [
    {
      ...option(
        `${context.prefix}-ask`,
        request.title,
        request.summary,
        "A yes buys time to do it properly. A no costs days and some goodwill.",
        Math.round(context.investment * 0.9),
        movable ? yes : no,
        ["ask", context.profileId],
        context.framework,
        movable
          ? "The date was chosen for convenience, so asking cost little and bought real time. The evidence said as much."
          : "The date belonged to somebody with a reason for it. The evidence said so, and asking used days you needed.",
        "Before asking, write down who chose the date, why, and what is lost if it slips.",
        movable ? DATE_MOVED_PAYOFF : DATE_REFUSED_COST,
      ),
      reply: request[movable ? "movable" : "real"][context.stageIndex],
    },
  ];
}

function makeAdditionalQuestion(
  scenario: PlayableScenario,
  stage: ScenarioStage,
  baseRound: ScenarioRound,
  stageIndex: number,
  profileIndex: number,
): ScenarioRound {
  const profile = ADDITIONAL_QUESTION_PROFILES[profileIndex];
  const pressure =
    CURRENT_SCENARIO_PRESSURES[scenario.id]?.[profileIndex] ??
    scenario.constraints[profileIndex % scenario.constraints.length];
  const pressureFact = PRESSURE_FACTS[scenario.id][profileIndex];
  const date = profile.dated
    ? stageDate(scenario.id, stageIndex, profileIndex)
    : null;
  const deadline = date?.text ?? "";
  const prefix = `${scenario.id}-${stage.id}-${profile.id}`;
  const investment = Math.max(
    150_000,
    Math.round(priceBaseFor(scenario) * (0.018 + profileIndex * 0.004)),
  );

  const context: OptionContext = {
    prefix,
    investment,
    stageIndex,
    pressure,
    baseRound,
    framework: profile.framework,
    profileId: profile.id,
  };

  return {
    id: prefix,
    sequence: stageIndex + 1,
    title: `${baseRound.title}: ${profile.title}`,
    decision: `${profile.decision} The decision on the table: ${baseRound.decision}`,
    tension: `${baseRound.tension}; current pressure: ${pressure}`,
    stakeholder: baseRound.stakeholder,
    briefing: `${baseRound.briefing} Since then: ${pressureFact}${deadline && " The team has also been given a date."}`,
    evidence: [
      {
        id: `${prefix}-signal`,
        type: profileIndex === 1 ? "risk" : "operations",
        title: profile.evidenceTitle,
        summary: `What changed: ${pressure}.`,
        detail: pressureFact,
      },
      {
        id: `${prefix}-stakeholder`,
        type: profileIndex === 0 ? "financial" : "brief",
        title: deadline ? "The date" : `${baseRound.stakeholder} decision note`,
        summary: deadline
          ? "What the team has been told about timing."
          : `The ${baseRound.stakeholder} has no spare people to add.`,
        detail:
          deadline ||
          `Any new work draws on the same team, and ${pressureFact[0].toLowerCase()}${pressureFact.slice(1)}`,
      },
    ],
    options: profile.shapes.map((shape): DecisionOption => {
      const base = OPTION_SHAPES[shape](context);
      if (date) {
        const { movable, ...held } = UNDER_DEADLINE[shape];
        const { coaching = base.coaching, extra } = date.movable ? movable : held;
        return {
          ...base,
          tradeoff: held.tradeoff,
          coaching,
          effects: addEffects(base.effects, extra),
        };
      }
      const rows = SHORT_OF_PEOPLE[shape];
      const words = rows ? (rows[stageIndex] ?? rows[rows.length - 1]) : {};
      return shape === "foundation"
        ? {
            ...base,
            ...words,
            tradeoff: "Improves readiness by drawing on the people who are already the bottleneck.",
            effects: addEffects(base.effects, SCARCE_PEOPLE_COST),
          }
        : { ...base, ...words };
    }).concat(date ? askToMove(context, scenario.id, date.movable) : []),
  };
}

function expandQuestionPools(scenario: PlayableScenario): PlayableScenario {
  const roundVariants = scenario.stages.reduce<Record<string, ScenarioRound[]>>(
    (variants, stage, index) => {
      const baseRound = scenario.rounds[index];
      const existing =
        scenario.roundVariants[stage.id] ??
        scenario.roundVariants[baseRound.id] ??
        [];
      variants[stage.id] = [
        ...existing,
        ...ADDITIONAL_QUESTION_PROFILES.map((_profile, profileIndex) =>
          makeAdditionalQuestion(
            scenario,
            stage,
            baseRound,
            index,
            profileIndex,
          ),
        ),
      ];
      return variants;
    },
    {},
  );

  // Listing options in the same order everywhere would let a player pass by
  // always taking the first, so the order turns with the stage and question.
  return {
    ...scenario,
    rounds: scenario.rounds.map((round, stage) => turnOptions(round, stage)),
    roundVariants: Object.fromEntries(
      scenario.stages.map((stage, index) => [
        stage.id,
        roundVariants[stage.id].map((round, variant) =>
          turnOptions(round, index + variant + 1),
        ),
      ]),
    ),
  };
}

function turnOptions(round: ScenarioRound, by: number): ScenarioRound {
  const isAsk = (option: DecisionOption) => option.tags.includes("ask");
  const ask = round.options.filter(isAsk);
  const others = round.options.filter((option) => !isAsk(option));
  const start = by % others.length;
  const turned = [...others.slice(start), ...others.slice(0, start)];
  // The others keep the order they had without it, and it moves around them.
  turned.splice((by + round.sequence) % (others.length + 1), 0, ...ask);
  return { ...round, options: turned };
}

const industryDefinitions: ScenarioPackDefinition[] = [
  {
    id: "saas-ai-scale",
    title: "Cloud Velocity",
    industry: "SaaS",
    summary:
      "A cloud software company must launch trusted AI features while protecting reliability, margins, and customer confidence.",
    mandate:
      "Create differentiated AI growth within two planning cycles without allowing hallucinations, cloud cost, or rushed delivery to erode the core product.",
    context:
      "Competitors are shipping assistants rapidly, enterprise customers want proof of control, and the board expects expansion revenue.",
    constraints: ["Competitive release pressure", "Usage-based model cost", "Customer trust", "Multi-tenant data boundaries"],
    priceBase: 24_000_000,
    // Ships fast on a capable platform, with almost no controls under it.
    posture: {
      valueOutlook: 46,
      deliveryMomentum: 48,
      workforceTrust: 50,
      riskExposure: 44,
      governanceMaturity: 30,
      technicalResilience: 52,
      leadershipAlignment: 50,
      transformationDebt: 34,
    },
    // Growth and shipping speed; controls are not what this board counts.
    weights: weighting(
      ["valueOutlook", "deliveryMomentum"],
      ["governanceMaturity", "workforceTrust"],
      { from: "technicalResilience", to: "workforceTrust", points: 6 },
    ),
    focuses: [
      { focus: "choose a defensible AI product promise", risk: "chasing feature parity without customer value" },
      { focus: "fund the first customer workflows", risk: "weak product-market evidence and rising inference cost" },
      { focus: "establish evaluation and release controls", risk: "hallucinations and tenant-data exposure" },
      { focus: "redesign product, support, and sales work", risk: "poor adoption and incentive conflict" },
      { focus: "present the growth and margin case", risk: "revenue optimism unsupported by unit economics" },
      { focus: "standardize the AI product operating model", risk: "duplicated platforms and inconsistent quality" },
    ],
  },
  {
    id: "financial-services-governance",
    title: "Trust at Scale",
    industry: "Financial Services",
    summary:
      "A bank must scale customer and employee AI while meeting strict model-risk, privacy, fairness, and audit expectations.",
    mandate:
      "Deliver measurable customer and operational value while preserving explainability, regulatory confidence, and fair outcomes.",
    context:
      "Business lines want faster automation, regulators expect traceable controls, and legacy decision systems constrain integration.",
    constraints: ["Model-risk governance", "Fair-lending obligations", "Sensitive financial data", "Legacy core systems"],
    priceBase: 60_000_000,
    // Controls are mature and delivery is not; decades of core systems to carry.
    posture: {
      valueOutlook: 40,
      deliveryMomentum: 30,
      workforceTrust: 48,
      riskExposure: 32,
      governanceMaturity: 52,
      technicalResilience: 46,
      leadershipAlignment: 50,
      transformationDebt: 42,
    },
    // Judged on control and exposure long before it is judged on pace.
    weights: weighting(
      ["governanceMaturity", "riskExposure"],
      ["deliveryMomentum", "valueOutlook"],
      { from: "technicalResilience", to: "riskExposure", points: 4 },
    ),
    focuses: [
      { focus: "set the bank's acceptable AI ambition", risk: "unclear accountability across three lines of defense" },
      { focus: "prioritize service and operations use cases", risk: "automating weak or biased processes" },
      { focus: "integrate model inventory, testing, and monitoring", risk: "unexplainable or unfair customer outcomes" },
      { focus: "prepare bankers and operations teams for redesigned work", risk: "control bypass and low employee trust" },
      { focus: "defend the value and compliance case", risk: "regulatory remediation and reputational loss" },
    ],
  },
  {
    id: "healthcare-clinical-adoption",
    title: "Care, Capacity, and Confidence",
    industry: "Healthcare",
    summary:
      "A health system introduces AI into clinical and administrative workflows while protecting safety, equity, and clinician adoption.",
    mandate:
      "Increase care capacity and reduce workforce burden without compromising clinical judgment, patient safety, or equitable access.",
    context:
      "Clinician burnout is high, patient demand exceeds capacity, and fragmented clinical data complicates safe evaluation.",
    constraints: ["Patient safety", "Clinical validation", "Protected health information", "Clinician workflow burden"],
    priceBase: 32_000_000,
    // Strong clinical governance, a workforce already at its limit.
    posture: {
      valueOutlook: 38,
      deliveryMomentum: 32,
      workforceTrust: 40,
      riskExposure: 34,
      governanceMaturity: 52,
      technicalResilience: 40,
      leadershipAlignment: 46,
      transformationDebt: 38,
    },
    // Safety and the people delivering care outrank throughput.
    weights: weighting(
      ["workforceTrust", "riskExposure"],
      ["valueOutlook", "leadershipAlignment"],
      { from: "governanceMaturity", to: "valueOutlook", points: 2 },
    ),
    focuses: [
      { focus: "define where AI may support care", risk: "using automation beyond validated clinical boundaries" },
      { focus: "select high-burden workflows for pilots", risk: "adding clicks without improving patient outcomes" },
      { focus: "establish clinical evaluation and escalation", risk: "missed deterioration, bias, and automation complacency" },
      { focus: "build clinician participation and confidence", risk: "workarounds and rejection of useful tools" },
      { focus: "present a safe capacity expansion plan", risk: "scaling before evidence is clinically credible" },
    ],
  },
  {
    id: "manufacturing-intelligent-operations",
    title: "Intelligent Operations",
    industry: "Manufacturing",
    summary:
      "A diversified manufacturer must apply AI across plants, maintenance, quality, and planning without disrupting production.",
    mandate:
      "Improve throughput, quality, and asset reliability while protecting worker safety and operational continuity.",
    context:
      "Plants have different equipment and data maturity, margins are tight, and operations leaders distrust enterprise technology programs.",
    constraints: ["Mixed plant maturity", "Operational technology security", "Downtime sensitivity", "Frontline skills"],
    priceBase: 38_000_000,
    // Reliable plants and weak data, and no trust in enterprise programs.
    posture: {
      valueOutlook: 42,
      deliveryMomentum: 38,
      workforceTrust: 42,
      riskExposure: 44,
      governanceMaturity: 34,
      technicalResilience: 54,
      leadershipAlignment: 36,
      transformationDebt: 40,
    },
    // A plant is judged on whether it keeps running safely.
    weights: weighting(
      ["technicalResilience", "riskExposure"],
      ["valueOutlook", "leadershipAlignment"],
    ),
    focuses: [
      { focus: "align plants on an operations value thesis", risk: "central standards that ignore local operating reality" },
      { focus: "choose predictive maintenance and quality bets", risk: "weak sensor data and unclear failure economics" },
      { focus: "secure AI across IT and operational technology", risk: "production disruption and unsafe recommendations" },
      { focus: "equip supervisors and technicians to redesign work", risk: "workforce resistance and loss of tacit knowledge" },
      { focus: "fund a repeatable multi-plant rollout", risk: "copying pilots without readiness evidence" },
    ],
  },
  {
    id: "government-responsible-services",
    title: "Public Value, Responsible AI",
    industry: "Government",
    summary:
      "A public agency must improve citizen services with AI while maintaining due process, accessibility, transparency, and public trust.",
    mandate:
      "Reduce service delays and administrative burden without creating opaque decisions or unequal access to public services.",
    context:
      "Case backlogs are growing, procurement is slow, legacy records are fragmented, and public scrutiny is high.",
    constraints: ["Due process", "Accessibility", "Procurement rules", "Public-record obligations", "Digital inclusion"],
    priceBase: 28_000_000,
    // Process discipline and public accountability; almost no delivery speed.
    posture: {
      valueOutlook: 36,
      deliveryMomentum: 28,
      workforceTrust: 50,
      riskExposure: 30,
      governanceMaturity: 56,
      technicalResilience: 36,
      leadershipAlignment: 44,
      transformationDebt: 44,
    },
    // Accountable to the public first: process, fairness, and standing.
    weights: weighting(
      ["governanceMaturity", "workforceTrust", "leadershipAlignment"],
      ["deliveryMomentum", "valueOutlook", "transformationDebt"],
      { from: "technicalResilience", to: "valueOutlook", points: 2 },
    ),
    focuses: [
      { focus: "define acceptable public-service uses of AI", risk: "delegating consequential decisions to opaque systems" },
      { focus: "prioritize high-volume service workflows", risk: "excluding residents with limited digital access" },
      { focus: "establish transparency, appeal, and audit controls", risk: "unreviewable decisions and public distrust" },
      { focus: "prepare civil servants and service partners", risk: "deskilling and inconsistent human oversight" },
      { focus: "defend value to oversight bodies", risk: "benefits that cannot withstand public examination" },
      { focus: "embed responsible procurement and lifecycle ownership", risk: "vendor dependency and abandoned pilots" },
    ],
  },
  {
    id: "retail-margin-growth",
    title: "Margin and Momentum",
    industry: "Retail",
    summary:
      "A retailer must balance AI-led margin improvement, personalization, supply optimization, and workforce enablement.",
    mandate:
      "Improve profitable growth this fiscal year without eroding customer trust, frontline execution, or pricing discipline.",
    context:
      "Traffic is uneven, promotions are compressing margin, inventory is imbalanced, and stores face persistent labor pressure.",
    constraints: ["Thin margins", "Seasonal demand", "Customer-data consent", "Store adoption"],
    priceBase: 26_000_000,
    // Commercially quick, governed loosely, and run by tired stores.
    posture: {
      valueOutlook: 48,
      deliveryMomentum: 50,
      workforceTrust: 42,
      riskExposure: 42,
      governanceMaturity: 32,
      technicalResilience: 42,
      leadershipAlignment: 48,
      transformationDebt: 36,
    },
    // Commercial results this quarter, with the platform a means to them.
    weights: weighting(
      ["valueOutlook", "deliveryMomentum"],
      ["technicalResilience", "leadershipAlignment"],
      { from: "transformationDebt", to: "deliveryMomentum", points: 2 },
    ),
    focuses: [
      { focus: "balance growth and efficiency priorities", risk: "a disconnected portfolio of short-term experiments" },
      { focus: "choose personalization and supply-chain bets", risk: "margin leakage and unreliable demand signals" },
      { focus: "govern customer data and automated pricing", risk: "privacy concerns and unfair customer treatment" },
      { focus: "redesign store and merchandising work", risk: "frontline burden and ignored recommendations" },
      { focus: "commit to a peak-season scale plan", risk: "operational failure during the highest-value period" },
    ],
  },
  {
    id: "energy-resilient-operations",
    title: "Grid Intelligence",
    industry: "Energy",
    summary:
      "An energy provider must modernize forecasting, field operations, and asset management while protecting safety and grid resilience.",
    mandate:
      "Use AI to improve reliability and transition planning without weakening safety, cyber defense, or regulatory confidence.",
    context:
      "Extreme weather is increasing, assets are aging, renewable variability is growing, and regulators demand affordable reliability.",
    constraints: ["Critical infrastructure security", "Safety", "Weather volatility", "Regulatory oversight"],
    priceBase: 52_000_000,
    // A safety culture that governs well and moves slowly, on ageing assets.
    posture: {
      valueOutlook: 40,
      deliveryMomentum: 34,
      workforceTrust: 46,
      riskExposure: 32,
      governanceMaturity: 54,
      technicalResilience: 44,
      leadershipAlignment: 48,
      transformationDebt: 42,
    },
    // Reliability and safety are the licence to operate.
    weights: weighting(
      ["technicalResilience", "riskExposure"],
      ["workforceTrust", "leadershipAlignment"],
    ),
    focuses: [
      { focus: "define AI's role in reliability and transition", risk: "optimizing one objective at the expense of grid stability" },
      { focus: "prioritize forecasting and asset-health use cases", risk: "incomplete field data and false confidence" },
      { focus: "establish critical-infrastructure controls", risk: "cyber compromise and unsafe automated actions" },
      { focus: "prepare dispatchers, engineers, and field crews", risk: "automation complacency and weak emergency response" },
      { focus: "defend the reliability investment plan", risk: "cost recovery without measurable customer benefit" },
    ],
  },
  {
    id: "startup-ai-native-growth",
    title: "Runway to Responsible Scale",
    industry: "Startup",
    summary:
      "An AI-native startup must find repeatable value before runway expires while building enough trust and resilience to scale.",
    mandate:
      "Reach credible product-market fit and sustainable unit economics without creating existential technical or trust debt.",
    context:
      "The company has eighteen months of runway, rapid customer interest, a small team, and a product that depends on external models.",
    constraints: ["Limited runway", "Small team", "Model-vendor dependency", "Fast-changing customer needs"],
    priceBase: 8_000_000,
    // Moves faster than anyone else and has built almost no governance.
    posture: {
      valueOutlook: 44,
      deliveryMomentum: 56,
      workforceTrust: 46,
      riskExposure: 44,
      governanceMaturity: 28,
      technicalResilience: 42,
      leadershipAlignment: 50,
      transformationDebt: 32,
    },
    // Traction is the only thing the next round is judged on.
    weights: weighting(
      ["valueOutlook", "deliveryMomentum"],
      ["governanceMaturity", "leadershipAlignment"],
    ),
    focuses: [
      { focus: "choose the narrowest valuable customer promise", risk: "spreading runway across too many markets" },
      { focus: "turn design partners into repeatable evidence", risk: "custom work disguised as product-market fit" },
      { focus: "add minimum viable safety and reliability controls", risk: "a trust incident that the company cannot absorb" },
      { focus: "choose a financing and scale path", risk: "growth that worsens unit economics" },
      { focus: "prove the economics behind the growth", risk: "revenue that hides a widening cost to serve" },
    ],
  },
];

const coreDefinitions: ScenarioPackDefinition[] = [
  {
    id: "shadow-ai-crisis",
    title: "Shadow AI Crisis",
    industry: "Cross-industry",
    summary:
      "Unapproved AI use has spread faster than policy, exposing sensitive information while revealing strong employee demand.",
    mandate:
      "Contain immediate exposure, preserve employee reporting trust, and convert hidden adoption into a governed value program.",
    context:
      "An internal review found hundreds of unapproved tools, inconsistent data handling, and several high-value employee-created workflows.",
    constraints: ["Unknown tool inventory", "Sensitive-data exposure", "Employee fear", "Urgent executive scrutiny"],
    priceBase: 18_000_000,
    // Exposure already high, trust already damaged, governance absent.
    posture: {
      valueOutlook: 44,
      deliveryMomentum: 44,
      workforceTrust: 32,
      riskExposure: 50,
      governanceMaturity: 26,
      technicalResilience: 38,
      leadershipAlignment: 40,
      transformationDebt: 40,
    },
    // The crisis is about whether employees will report again, and whether
    // they get a safe route quickly enough to use it.
    weights: weighting(
      ["workforceTrust", "riskExposure"],
      ["technicalResilience", "leadershipAlignment"],
      { from: "riskExposure", to: "deliveryMomentum", points: 5 },
    ),
    focuses: [
      { focus: "respond publicly to the discovery", risk: "driving usage further underground" },
      { focus: "triage tools and valuable workflows", risk: "treating every use as equally dangerous" },
      { focus: "create a secure approved path", risk: "controls that are too slow to use" },
      { focus: "rebuild employee and executive trust", risk: "punitive accountability and low reporting" },
      { focus: "turn the crisis into a funded program", risk: "returning to fragmented adoption after attention fades" },
    ],
  },
  {
    id: "cost-cutting-mandate",
    title: "Cost-Cutting Mandate",
    industry: "Cross-industry",
    summary:
      "Leadership expects AI to reduce operating cost quickly during a difficult budget cycle.",
    mandate:
      "Produce credible savings while protecting service quality, workforce trust, and capabilities needed for future growth.",
    context:
      "The board has reduced the operating plan, functions are proposing automation targets, and few ideas have validated baselines.",
    constraints: ["Near-term savings target", "Workforce anxiety", "Weak cost baselines", "Service-level commitments"],
    priceBase: 20_000_000,
    // Executives aligned behind the cut; the workforce is not.
    posture: {
      valueOutlook: 38,
      deliveryMomentum: 40,
      workforceTrust: 28,
      riskExposure: 40,
      governanceMaturity: 38,
      technicalResilience: 40,
      leadershipAlignment: 54,
      transformationDebt: 42,
    },
    // Savings that hold, without gutting the people who deliver them.
    weights: weighting(
      ["valueOutlook", "workforceTrust"],
      ["technicalResilience", "leadershipAlignment"],
    ),
    focuses: [
      { focus: "translate the savings target into principles", risk: "unfocused headcount reduction labeled as transformation" },
      { focus: "select measurable cost and productivity opportunities", risk: "double-counted savings and hidden implementation cost" },
      { focus: "protect quality and control during automation", risk: "customer harm and operational failure" },
      { focus: "redesign roles with affected teams", risk: "resistance, attrition, and lost expertise" },
      { focus: "present realized savings and reinvestment choices", risk: "short-term cuts that destroy strategic capability" },
    ],
  },
  {
    id: "innovation-first",
    title: "Innovation First",
    industry: "Cross-industry",
    summary:
      "The CEO wants an aggressive AI innovation portfolio before competitors establish a durable advantage.",
    mandate:
      "Create differentiated growth options rapidly while making risk, funding, and scale decisions explicit.",
    context:
      "Executives fear disruption, teams have many ideas, customer evidence is limited, and governance is viewed as a potential bottleneck.",
    constraints: ["High uncertainty", "Executive urgency", "Scarce specialist talent", "Unproven customer demand"],
    priceBase: 30_000_000,
    // Enthusiasm and funding well ahead of discipline and evidence.
    posture: {
      valueOutlook: 52,
      deliveryMomentum: 54,
      workforceTrust: 48,
      riskExposure: 48,
      governanceMaturity: 26,
      technicalResilience: 38,
      leadershipAlignment: 54,
      transformationDebt: 34,
    },
    // Differentiated value, fast; everything else is overhead to this CEO.
    weights: weighting(
      ["valueOutlook", "deliveryMomentum"],
      ["transformationDebt", "governanceMaturity"],
    ),
    focuses: [
      { focus: "define the strategic innovation thesis", risk: "technology exploration without a customer advantage" },
      { focus: "build a portfolio of differentiated experiments", risk: "too many pilots and no learning cadence" },
      { focus: "set proportional risk boundaries", risk: "either uncontrolled exposure or innovation theater" },
      { focus: "protect capacity for discovery and adoption", risk: "innovation work losing to operational priorities" },
      { focus: "choose which options deserve scale funding", risk: "continuing exciting ideas without evidence" },
    ],
  },
  {
    id: "legacy-transformation",
    title: "Legacy Transformation",
    industry: "Cross-industry",
    summary:
      "A global enterprise must modernize fragmented data, technology, and operating practices while still delivering near-term AI value.",
    mandate:
      "Use AI transformation to simplify the enterprise rather than adding another layer of platforms, vendors, and organizational debt.",
    context:
      "Business units operate different systems and processes, past transformation programs lost trust, and leaders still expect early wins.",
    constraints: ["Fragmented architecture", "Transformation fatigue", "Regional autonomy", "Long replacement timelines"],
    priceBase: 75_000_000,
    // Fragmented everywhere and tired of transformation, carrying the most debt.
    posture: {
      valueOutlook: 34,
      deliveryMomentum: 30,
      workforceTrust: 36,
      riskExposure: 42,
      governanceMaturity: 40,
      technicalResilience: 32,
      leadershipAlignment: 36,
      transformationDebt: 46,
    },
    // Success is a simpler enterprise, measured in debt retired.
    weights: weighting(
      ["transformationDebt", "technicalResilience"],
      ["leadershipAlignment", "valueOutlook"],
      { from: "governanceMaturity", to: "valueOutlook", points: 2 },
    ),
    focuses: [
      { focus: "set a modernization and value thesis", risk: "another technology-led program without business ownership" },
      { focus: "choose value streams that expose reusable needs", risk: "local wins that deepen fragmentation" },
      { focus: "establish shared data and platform boundaries", risk: "centralization that becomes a delivery bottleneck" },
      { focus: "repair trust and redesign decision rights", risk: "transformation fatigue and passive resistance" },
      { focus: "sequence retirement and migration investments", risk: "funding new AI while preserving every legacy dependency" },
      { focus: "embed federated ownership and standards", risk: "unclear accountability between enterprise and business units" },
      { focus: "prove durable simplification and value", risk: "declaring success from activity rather than retired debt" },
    ],
  },
  {
    id: "agentic-ai-governance",
    title: "Agents in Production",
    industry: "Cross-industry",
    summary:
      "Teams want AI agents to act inside business systems, and leadership must decide how much autonomy to grant and who answers for it.",
    mandate:
      "Put agents into real workflows without granting access or autonomy the organization cannot observe, limit, or reverse.",
    context:
      "Several agent pilots can call internal tools, some run on a developer's own credentials, and no one has an inventory of what they can change.",
    constraints: ["Shared and over-broad credentials", "No agent inventory", "Irreversible system actions", "Pressure to show productivity"],
    priceBase: 11_500_000,
    startingCapital: 11_500_000,
    // Capable builders and eager sponsors, with little control over what agents do.
    posture: {
      valueOutlook: 44,
      deliveryMomentum: 50,
      workforceTrust: 44,
      riskExposure: 48,
      governanceMaturity: 28,
      technicalResilience: 42,
      leadershipAlignment: 46,
      transformationDebt: 38,
    },
    // What the board counts: exposure and the controls that contain it.
    weights: weighting(
      ["riskExposure", "governanceMaturity"],
      ["leadershipAlignment", "workforceTrust"],
    ),
    focuses: AGENTIC_STAGE_TITLES.map((title) => ({ title, focus: "", risk: "" })),
  },
];

// Written question by question, so the template never touches it.
function createAgenticScenario(
  definition: ScenarioPackDefinition,
): PlayableScenario {
  const base = scenarioFrame(definition);
  const pools = agenticPools(definition.id, base.stages);
  return {
    ...base,
    rounds: pools.map((pool) => pool[0]),
    roundVariants: Object.fromEntries(
      base.stages.map((stage, index) => [stage.id, pools[index].slice(1)]),
    ),
  };
}

export const coreScenarios = coreDefinitions.map((definition) =>
  definition.id === "agentic-ai-governance"
    ? createAgenticScenario(definition)
    : withMemory(expandQuestionPools(createScenarioPack(definition))),
);
export const industryScenarios = [
  withMemory(expandQuestionPools(siliconHorizonScenario)),
  withMemory(expandQuestionPools(billableHourScenario)),
  ...industryDefinitions
    .map(createScenarioPack)
    .map(expandQuestionPools)
    .map(withMemory),
];
export const builtInScenarios = [...industryScenarios, ...coreScenarios];

// Resolves the parent of a scenario design. Covers the playable registry plus
// the blank canvas, which designs can be parented to but players cannot pick.
export function resolveBaseScenario(
  scenarioId: string,
): PlayableScenario | undefined {
  if (scenarioId === BLANK_BASE_SCENARIO_ID) return blankBaseScenario;
  return builtInScenarios.find((scenario) => scenario.id === scenarioId);
}
