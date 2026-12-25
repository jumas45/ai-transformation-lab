import {
  buildCounterfactual,
  calculateOverallScore,
  resolveScenarioRound,
  type AppliedEffect,
  type ExecutiveReport,
  type GameMetrics,
  type GoalAttainmentItem,
  type SimulationState,
} from "./engine";
import type { MetricKey, PlayableScenario } from "./scenario";

/**
 * One total per score. A decision can move the same score more than once, by
 * its own effect and by how scores act on each other, and those read as a
 * contradiction side by side. Scores that end where they began are left out.
 */
export function netEffects(
  effects: AppliedEffect[],
): { metric: MetricKey; delta: number }[] {
  const totals = new Map<MetricKey, number>();
  for (const { metric, delta } of effects) {
    totals.set(metric, (totals.get(metric) ?? 0) + delta);
  }
  return [...totals]
    .filter(([, delta]) => delta !== 0)
    .map(([metric, delta]) => ({ metric, delta }));
}

/** What a finished run shows, worked out from its record rather than a template. */
export interface TrajectoryPoint {
  stage: number;
  label: string;
  /** The choice made at this stage; empty at the start. */
  choice: string;
  score: number;
  metrics: GameMetrics;
}

export interface TrajectoryArrival {
  stage: number;
  cause: string;
  label: string;
}

export interface Trajectory {
  points: TrajectoryPoint[];
  arrivals: TrajectoryArrival[];
}

export interface TurningPoint {
  stage: number;
  chosen: string;
  optionId: string;
  alternative: string;
  /** Whole points of overall readiness the other option would have added. */
  gain: number;
}

export interface RunInsights {
  turningPoint: TurningPoint | null;
  strengths: string[];
  watchouts: string[];
  actionPlan: { thirty: string; sixty: string; ninety: string };
  reflectionQuestions: string[];
}

interface Dimension {
  label: string;
  inverse?: boolean;
  /** A first step that moves this dimension. */
  repair: string;
}

const DIMENSIONS: Record<MetricKey, Dimension> = {
  valueOutlook: {
    label: "Value outlook",
    repair: "Pick the one result finance can already trace and put its owner, baseline and next number in writing.",
  },
  deliveryMomentum: {
    label: "Delivery momentum",
    repair: "Name the single blocker holding up the most work and give one person the authority to clear it.",
  },
  workforceTrust: {
    label: "Workforce trust",
    repair: "Meet the most affected team, say what will and will not change for them, and act on one thing they ask for.",
  },
  riskExposure: {
    label: "Risk exposure",
    inverse: true,
    repair: "List the three largest open exposures, and pause or limit the one nobody has formally accepted.",
  },
  governanceMaturity: {
    label: "Governance maturity",
    repair: "Name who approves, who can stop, and who answers for each live system.",
  },
  technicalResilience: {
    label: "Technical resilience",
    repair: "Rehearse one failure of the system people depend on most, and fix what the rehearsal finds.",
  },
  leadershipAlignment: {
    label: "Leadership alignment",
    repair: "Get the sponsors to agree in one meeting on what they will fund next and what they will stop.",
  },
  transformationDebt: {
    label: "Transformation debt",
    inverse: true,
    repair: "Choose the workaround that slows the most teams and schedule its removal before new work starts.",
  },
};
const KEYS = Object.keys(DIMENSIONS) as MetricKey[];

const GOAL_METRIC: Partial<Record<GoalAttainmentItem["id"], MetricKey>> = {
  riskLimit: "riskExposure",
  workforceFloor: "workforceTrust",
  debtLimit: "transformationDebt",
};

const health = (key: MetricKey, metrics: GameMetrics) =>
  DIMENSIONS[key].inverse ? 100 - metrics[key] : metrics[key];
const signed = (value: number) => `${value > 0 ? "+" : ""}${value}`;
const points = (value: number) => `${value} point${value === 1 ? "" : "s"}`;

export function buildTrajectory(
  state: SimulationState,
  scenario: PlayableScenario,
): Trajectory {
  const weights = state.scenarioSnapshot?.scoringWeights ?? scenario.scoringWeights;
  const titleOf = new Map(
    state.decisions.map((decision) => [decision.optionId, decision.optionTitle]),
  );
  const seen = new Set<string>();

  return {
    points: state.snapshots.map((snapshot, index) => ({
      stage: index,
      label: index === 0 ? "Start" : `Stage ${index}`,
      choice: state.decisions[index - 1]?.optionTitle ?? "",
      score: calculateOverallScore(snapshot.metrics, weights),
      metrics: snapshot.metrics,
    })),
    arrivals: state.contributionLedger.flatMap((effect) => {
      const id = `${effect.round}-${effect.sourceId}-${effect.label}`;
      const cause = titleOf.get(effect.sourceId);
      if (effect.sourceType !== "delayed" || !cause || seen.has(id)) return [];
      seen.add(id);
      return [{ stage: effect.round, cause, label: effect.label }];
    }),
  };
}

/** The one different choice that would have raised the final score the most. */
function findTurningPoint(
  state: SimulationState,
  scenario: PlayableScenario,
): TurningPoint | null {
  let best: TurningPoint | null = null;

  state.decisions.forEach((decision, index) => {
    for (const option of resolveScenarioRound(scenario, state, index).options) {
      if (option.id === decision.optionId) continue;
      try {
        const replay = buildCounterfactual(
          scenario,
          state.configSnapshot,
          state.decisions,
          index,
          option.id,
        );
        const gain = replay.alternateScore - replay.originalScore;
        if (gain > (best?.gain ?? 0)) {
          best = {
            stage: decision.roundSequence,
            chosen: decision.optionTitle,
            optionId: option.id,
            alternative: option.title,
            gain,
          };
        }
      } catch {
        // The budget would not have covered this path, so it was never open.
      }
    }
  });

  return best;
}

/** The choice that helped or hurt one dimension the most, over the whole run. */
function mainCause(state: SimulationState, key: MetricKey, helped: boolean) {
  const direction = (DIMENSIONS[key].inverse ? -1 : 1) * (helped ? 1 : -1);
  const totals = new Map<string, number>();
  for (const effect of state.contributionLedger) {
    if (effect.metric !== key) continue;
    totals.set(effect.sourceId, (totals.get(effect.sourceId) ?? 0) + effect.delta);
  }
  return state.decisions
    .map((decision) => ({
      title: decision.optionTitle,
      delta: totals.get(decision.optionId) ?? 0,
    }))
    .filter((cause) => cause.delta * direction > 0)
    .sort((a, b) => b.delta * direction - a.delta * direction)[0];
}

function describe(state: SimulationState, key: MetricKey, helped: boolean): string {
  const now = state.metrics[key];
  const change = now - state.snapshots[0].metrics[key];
  const moved = change === 0 ? "unchanged from the start" : `${signed(change)} from the start`;
  const cause = mainCause(state, key, helped);
  const because = cause
    ? ` “${cause.title}” ${cause.delta > 0 ? "raised" : "lowered"} it most (${signed(cause.delta)}).`
    : "";
  return `${DIMENSIONS[key].label} ended at ${now}, ${moved}.${because}`;
}

export function buildRunInsights(
  state: SimulationState,
  scenario: PlayableScenario,
  report: ExecutiveReport,
): RunInsights {
  const ranked = [...KEYS].sort(
    (a, b) => health(b, state.metrics) - health(a, state.metrics),
  );
  const strongest = ranked.slice(0, 3);
  const weakest = ranked.slice(-3).reverse();
  const turningPoint = findTurningPoint(state, scenario);

  const missed = report.goalAttainment.goals
    .filter((goal) => !goal.met)
    .sort((a, b) => a.margin - b.margin);
  // Overall readiness has no repair of its own: it moves with its weakest part.
  const repairKey = (goal: GoalAttainmentItem) => GOAL_METRIC[goal.id] ?? weakest[0];
  const gap = (goal: GoalAttainmentItem) =>
    `${goal.label} missed its target by ${points(Math.abs(goal.margin))}.`;
  const pointer = (goal: GoalAttainmentItem) =>
    GOAL_METRIC[goal.id]
      ? ""
      : ` ${DIMENSIONS[weakest[0]].label} was the weakest part at ${state.metrics[weakest[0]]}.`;
  const [first, second] = missed;
  const firstKey = first ? repairKey(first) : weakest[0];
  const nextWeakest = weakest.find((key) => key !== firstKey) ?? weakest[0];

  const thirty = first
    ? `${gap(first)}${pointer(first)} ${DIMENSIONS[firstKey].repair}`
    : `${DIMENSIONS[firstKey].label} is your weakest area at ${state.metrics[firstKey]}, though you met every goal. ${DIMENSIONS[firstKey].repair}`;
  const sixty = turningPoint
    ? `Revisit stage ${turningPoint.stage}. In this model, “${turningPoint.alternative}” would have ended ${points(turningPoint.gain)} higher than “${turningPoint.chosen}”. Find out whether the same is true of a live decision.`
    : `No single different choice would have scored higher, so work on the next weakest area. ${DIMENSIONS[nextWeakest].repair}`;
  const secondKey = second ? repairKey(second) : nextWeakest;
  const ninety = `${second ? gap(second) : `Check ${DIMENSIONS[secondKey].label.toLowerCase()} again.`} ${
    secondKey === firstKey
      ? "Measure it again before funding the next step."
      : `${DIMENSIONS[secondKey].repair}`
  } Fund the next step only if ${DIMENSIONS[strongest[0]].label.toLowerCase()} is still near ${state.metrics[strongest[0]]}.`;

  const revisited = turningPoint
    ? state.decisions.find((d) => d.roundSequence === turningPoint.stage)
    : state.decisions[0];
  const sore = weakest
    .map((key) => ({ key, cause: mainCause(state, key, false) }))
    .find((item) => item.cause);

  return {
    turningPoint,
    strengths: strongest.map((key) => describe(state, key, true)),
    watchouts: weakest.map((key) => describe(state, key, false)),
    actionPlan: { thirty, sixty, ninety },
    reflectionQuestions: [
      revisited
        ? `At stage ${revisited.roundSequence} you wrote: “${revisited.rationale}” Knowing how it ended, would you write the same reason again?`
        : "Which reason would you write differently now?",
      sore
        ? `“${sore.cause!.title}” cost you the most on ${DIMENSIONS[sore.key].label.toLowerCase()}. What did you know then that pointed to it?`
        : "Which cost did you see coming, and which did you not?",
      first
        ? `You missed ${first.label.toLowerCase()}. Which decision traded it away, and was the trade deliberate?`
        : "You met every goal. Which one would you have given up first if the budget had been cut in half?",
    ],
  };
}
