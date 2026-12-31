import { applyMemory } from "./choice-memory";
import type {
  DecisionOption,
  MetricEffect,
  MetricKey,
  PlayableScenario,
  ScenarioRound,
} from "./scenario";

// Listed as values, not only as unions, so the import gate and the prompt
// builder can check a string from a file against the same source of truth the
// types come from.
export const GAME_MODES = ["learning", "assessment"] as const;
export type GameMode = (typeof GAME_MODES)[number];

export type SimulationPhase = "briefing" | "active" | "consequence" | "complete";

export const THRESHOLD_PRESETS = ["balanced", "growth", "resilience"] as const;
export type ThresholdPreset = (typeof THRESHOLD_PRESETS)[number];

export interface GameMetrics {
  valueOutlook: number;
  deliveryMomentum: number;
  workforceTrust: number;
  riskExposure: number;
  governanceMaturity: number;
  technicalResilience: number;
  leadershipAlignment: number;
  transformationDebt: number;
}

export type ScoringWeights = Record<MetricKey, number>;

/** Legacy two-group weights retained for scenarios and runs saved before 0.2. */
export interface LegacyScoringWeights {
  positiveOutcomes: number;
  riskAndDebt: number;
}

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  valueOutlook: 12.5,
  deliveryMomentum: 12.5,
  workforceTrust: 12.5,
  riskExposure: 12.5,
  governanceMaturity: 12.5,
  technicalResilience: 12.5,
  leadershipAlignment: 12.5,
  transformationDebt: 12.5,
};

export interface ScenarioDefinition {
  id: string;
  version: string;
  title: string;
  maxTurns: number;
  apPerTurn: number;
  startingCapital: number;
  startingMetrics: GameMetrics;
}

export interface SimulationConfig {
  preset: ThresholdPreset;
  mode: GameMode;
  successThreshold: number;
  riskLimit: number;
  workforceFloor: number;
  debtLimit: number;
  consequenceSeverity: number;
  hintsEnabled: boolean;
  coachingEnabled: boolean;
  retriesAllowed: boolean;
}

export interface SimulationResources {
  budgetRemaining: number;
  changeCapacity: number;
}

export interface DecisionSubmission {
  optionId: string;
  rationale: string;
}

export interface AppliedEffect extends MetricEffect {
  sourceId: string;
  sourceType: "decision" | "delayed" | "interaction";
  label: string;
  round: number;
}

export interface DecisionRecord extends DecisionSubmission {
  roundId: string;
  roundSequence: number;
  optionTitle: string;
  framework: string;
  tags: string[];
  action: string;
  /** What somebody said back, for a choice that asked for something. */
  reply?: string;
  submittedAt: string;
  beforeMetrics: GameMetrics;
  afterMetrics: GameMetrics;
  appliedEffects: AppliedEffect[];
}

export interface ScheduledEffect {
  dueRoundIndex: number;
  sourceId: string;
  label: string;
  effects: MetricEffect[];
}

export interface StateSnapshot {
  roundIndex: number;
  label: string;
  metrics: GameMetrics;
  resources: SimulationResources;
}

export interface ConsequenceSummary {
  optionId: string;
  optionTitle: string;
  headline: string;
  coaching: string;
  framework: string;
  appliedEffects: AppliedEffect[];
}

export interface SimulationState {
  sessionId: string;
  seed: string;
  selectedRoundIds: string[];
  scenarioSnapshot: PlayableScenario;
  scenarioId: string;
  scenarioVersion: string;
  scenarioTitle: string;
  phase: SimulationPhase;
  currentRoundIndex: number;
  maxRounds: number;
  configSnapshot: SimulationConfig;
  metrics: GameMetrics;
  resources: SimulationResources;
  decisions: DecisionRecord[];
  contributionLedger: AppliedEffect[];
  scheduledEffects: ScheduledEffect[];
  snapshots: StateSnapshot[];
  lastConsequence: ConsequenceSummary | null;
  startedAt: string;
  completedAt: string | null;
}

export interface SimulationCreationOptions {
  seed?: string;
  selectedRoundIds?: string[];
}

export interface ExecutiveReport {
  overallScore: number;
  outcomeBand: string;
  trajectory: string;
  goalAttainment: GoalAttainment;
  criticalMoments: Array<{
    round: number;
    insight: string;
    evidence: {
      roundId: string;
      optionId: string;
      optionTitle: string;
      rationale: string;
    };
  }>;
}

export type ThresholdKey =
  | "successThreshold"
  | "riskLimit"
  | "workforceFloor"
  | "debtLimit";

export type ThresholdGuidance = Record<
  ThresholdKey,
  { min: number; max: number }
>;

export interface GoalAttainmentItem {
  id: ThresholdKey;
  label: string;
  actual: number;
  target: number;
  comparison: "minimum" | "maximum";
  met: boolean;
  margin: number;
}

export interface GoalAttainment {
  metCount: number;
  total: number;
  allMet: boolean;
  goals: GoalAttainmentItem[];
}

export interface CounterfactualResult {
  changedDecision: {
    round: number;
    originalOptionId: string;
    replacementOptionId: string;
  };
  originalScore: number;
  alternateScore: number;
  metricDeltas: GameMetrics;
  alternateState: SimulationState;
}

export const METRIC_LABELS: Record<MetricKey, string> = {
  valueOutlook: "Value outlook",
  deliveryMomentum: "Delivery momentum",
  workforceTrust: "Workforce trust",
  riskExposure: "Risk exposure",
  governanceMaturity: "Governance maturity",
  technicalResilience: "Technical resilience",
  leadershipAlignment: "Leadership alignment",
  transformationDebt: "Transformation debt",
};

const POSITIVE_METRICS: MetricKey[] = [
  "valueOutlook",
  "deliveryMomentum",
  "workforceTrust",
  "governanceMaturity",
  "technicalResilience",
  "leadershipAlignment",
];

const NEGATIVE_METRICS: MetricKey[] = ["riskExposure", "transformationDebt"];

const PRESETS: Record<ThresholdPreset, Omit<SimulationConfig, "mode">> = {
  balanced: {
    preset: "balanced",
    successThreshold: 70,
    riskLimit: 72,
    workforceFloor: 30,
    debtLimit: 68,
    consequenceSeverity: 1,
    hintsEnabled: true,
    coachingEnabled: true,
    retriesAllowed: false,
  },
  growth: {
    preset: "growth",
    successThreshold: 74,
    riskLimit: 82,
    workforceFloor: 24,
    debtLimit: 78,
    consequenceSeverity: 1.1,
    hintsEnabled: true,
    coachingEnabled: true,
    retriesAllowed: false,
  },
  resilience: {
    preset: "resilience",
    successThreshold: 68,
    riskLimit: 60,
    workforceFloor: 38,
    debtLimit: 58,
    consequenceSeverity: 0.9,
    hintsEnabled: true,
    coachingEnabled: true,
    retriesAllowed: false,
  },
};

function clone<T>(value: T): T {
  return structuredClone(value);
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function makeSessionId(): string {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createRunSeed(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `run-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function stablePoolIndex(seed: string, poolId: string, poolSize: number): number {
  let hash = 2_166_136_261;
  const value = `${seed}:${poolId}`;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }

  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35);
  hash ^= hash >>> 16;

  return (hash >>> 0) % poolSize;
}

function getRoundPool(
  scenario: PlayableScenario,
  roundIndex: number,
): ScenarioRound[] {
  const baseRound = scenario.rounds[roundIndex];
  if (!baseRound) {
    throw new Error("The requested scenario round does not exist.");
  }

  const stageId = scenario.stages?.[roundIndex]?.id ?? baseRound.id;
  return [
    baseRound,
    ...(scenario.roundVariants?.[stageId] ??
      scenario.roundVariants?.[baseRound.id] ??
      []),
  ];
}

export function selectScenarioRoundIds(
  scenario: PlayableScenario,
  seed: string,
): string[] {
  return scenario.rounds.map((baseRound, roundIndex) => {
    const pool = getRoundPool(scenario, roundIndex);
    return pool[stablePoolIndex(seed, baseRound.id, pool.length)].id;
  });
}

export function resolveScenarioRound(
  scenario: PlayableScenario,
  state: Pick<SimulationState, "selectedRoundIds"> &
    Partial<Pick<SimulationState, "decisions">>,
  roundIndex: number,
): ScenarioRound {
  const pool = getRoundPool(scenario, roundIndex);
  const selectedId = state.selectedRoundIds?.[roundIndex];
  const round = pool.find((item) => item.id === selectedId) ?? pool[0];

  // Only choices made before this round count, so a replayed comparison of an
  // earlier stage sees the question as it was then.
  const earlier = (state.decisions ?? []).slice(0, roundIndex).flatMap(
    (decision) =>
      findScenarioRoundById(scenario, decision.roundId)?.options.find(
        (option) => option.id === decision.optionId,
      ) ?? [],
  );
  return applyMemory(round, earlier);
}

function findScenarioRoundById(
  scenario: PlayableScenario,
  roundId: string,
): ScenarioRound | undefined {
  for (let roundIndex = 0; roundIndex < scenario.rounds.length; roundIndex += 1) {
    const match = getRoundPool(scenario, roundIndex).find(
      (round) => round.id === roundId,
    );
    if (match) return match;
  }
  return undefined;
}

/**
 * The width of the band at each end of a dimension where progress gets harder.
 * An effect that pushes a metric within this many points of the limit it moves
 * toward lands proportionally weaker; anywhere else it applies as authored.
 * Scenarios start well clear of the ceiling on every dimension, so the first
 * move up one is always worth what its author says it is. A pack that opens with
 * a dimension deliberately near the floor (ADR-0030) starts inside the lower
 * band, and a decision that pushes it lower still moves it less than it says.
 */
const SATURATION_BAND = 30;

/**
 * Governance maturity and technical resilience above `ABSORPTION_ONSET` start to
 * absorb the risk and debt a decision creates, down to `MIN_ABSORPTION` of it.
 * This is what makes a fast, exposed decision affordable to one organization and
 * not to another. The onset sits where scenarios used to start, and packs now
 * open on both sides of it (ADR-0030): a mature organization inherits some
 * absorption, a young one has to earn all of it before it can afford to move.
 */
const ABSORPTION_ONSET = 40;
const ABSORPTION_SPAN = 30;
const MIN_ABSORPTION = 0.3;

/**
 * The foundation a run needs before momentum starts compounding instead of
 * costing. Two rounds of foundation work reach it from the middle of the range,
 * so a scenario that opens there can still get here in time to use it; the packs
 * that open furthest below it (ADR-0030) need most of their run to arrive, which
 * is the cost of starting without one.
 */
const COMPOUNDING_FOUNDATION = 50;

/** How much of an effect survives the distance left to the limit it moves toward. */
function saturationFactor(value: number, delta: number): number {
  const room = delta >= 0 ? 100 - value : value;
  return Math.min(1, room / SATURATION_BAND);
}

/** What the organization has built to carry a decision: controls and platform. */
function foundationStrength(metrics: GameMetrics): number {
  return (metrics.governanceMaturity + metrics.technicalResilience) / 2;
}

/** How much of the risk or debt a decision creates the organization takes on. */
function absorptionFactor(metrics: GameMetrics, effect: MetricEffect): number {
  if (effect.delta <= 0 || !NEGATIVE_METRICS.includes(effect.metric)) return 1;

  return Math.max(
    MIN_ABSORPTION,
    1 -
      Math.max(0, foundationStrength(metrics) - ABSORPTION_ONSET) /
        ABSORPTION_SPAN,
  );
}

function applyEffects(
  metrics: GameMetrics,
  effects: MetricEffect[],
  source: Omit<AppliedEffect, "metric" | "delta">,
  severity: number,
): { metrics: GameMetrics; ledger: AppliedEffect[] } {
  const nextMetrics = { ...metrics };
  const ledger = effects.map((effect) => {
    // Saturation reads the running value so repeated pushes at one dimension
    // decay; absorption reads the state the decision was taken in.
    const adjustedDelta = Math.round(
      effect.delta *
        severity *
        saturationFactor(nextMetrics[effect.metric], effect.delta) *
        absorptionFactor(metrics, effect),
    );
    nextMetrics[effect.metric] = clamp(
      nextMetrics[effect.metric] + adjustedDelta,
    );

    return {
      ...source,
      metric: effect.metric,
      delta: adjustedDelta,
    };
  });

  return { metrics: nextMetrics, ledger };
}

function applyInteractionEffects(
  metrics: GameMetrics,
  round: number,
): { metrics: GameMetrics; ledger: AppliedEffect[] } {
  const effects: MetricEffect[] = [];

  if (metrics.deliveryMomentum >= 65 && metrics.governanceMaturity < 45) {
    effects.push(
      { metric: "riskExposure", delta: 4 },
      { metric: "transformationDebt", delta: 4 },
    );
  }

  if (metrics.workforceTrust < 35 && metrics.deliveryMomentum >= 60) {
    effects.push({ metric: "transformationDebt", delta: 5 });
  }

  if (
    metrics.governanceMaturity >= 60 &&
    metrics.technicalResilience >= 60
  ) {
    effects.push({ metric: "riskExposure", delta: -3 });
  }

  // The mirror of the first rule: momentum on top of a foundation compounds
  // instead of costing. Reaching this state is what makes pace worth buying,
  // and it is why the same fast decision reads differently in round two and in
  // round five.
  if (
    metrics.deliveryMomentum >= 60 &&
    foundationStrength(metrics) >= COMPOUNDING_FOUNDATION
  ) {
    effects.push(
      { metric: "valueOutlook", delta: 4 },
      { metric: "workforceTrust", delta: 3 },
      { metric: "transformationDebt", delta: -3 },
    );
  }

  if (effects.length === 0) {
    return { metrics, ledger: [] };
  }

  return applyEffects(
    metrics,
    effects,
    {
      sourceId: "cross-dimension-interaction",
      sourceType: "interaction",
      label: "Cross-dimension interaction",
      round,
    },
    1,
  );
}

function scheduleOptionEffects(
  option: DecisionOption,
  currentRoundIndex: number,
): ScheduledEffect[] {
  return (option.delayedEffects ?? []).map((effect) => ({
    dueRoundIndex: currentRoundIndex + effect.afterRounds,
    sourceId: option.id,
    label: effect.label,
    effects: effect.effects,
  }));
}

// Positions within the scenario's reachable range, highest first. Absolute
// cutoffs would report the same band for every run of a scenario whose ceiling
// sits below them, which says more about the content than about the player.
const OUTCOME_BANDS: Array<{ position: number; label: string }> = [
  { position: 0.9, label: "Transformation-ready and resilient" },
  { position: 0.7, label: "Strong trajectory with material execution risks" },
  { position: 0.45, label: "Mixed readiness; corrective action required" },
  { position: 0.2, label: "Fragile transformation" },
];

function outcomeBand(score: number, reachable: ReachableScoreRange): string {
  const span = reachable.max - reachable.min;
  const position = span > 0 ? (score - reachable.min) / span : 1;

  return (
    OUTCOME_BANDS.find((band) => position >= band.position)?.label ??
    "Transformation at risk"
  );
}

function trajectoryFor(metrics: GameMetrics): string {
  if (
    metrics.valueOutlook >= 65 &&
    metrics.governanceMaturity >= 55 &&
    metrics.workforceTrust >= 50 &&
    metrics.riskExposure <= 55
  ) {
    return "Balanced transformation";
  }
  if (
    metrics.deliveryMomentum >= 70 &&
    (metrics.riskExposure >= 65 || metrics.transformationDebt >= 65)
  ) {
    return "Fragile acceleration";
  }
  if (
    metrics.governanceMaturity >= 70 &&
    metrics.deliveryMomentum < 50
  ) {
    return "Foundation-heavy delay";
  }
  if (metrics.workforceTrust < 35) return "Workforce rejection";
  if (metrics.valueOutlook >= 72) return "Value-led reinvention";
  return "Mixed transformation";
}

export function createConfigPreset(
  preset: ThresholdPreset,
  mode: GameMode,
): SimulationConfig {
  const selected = PRESETS[preset];
  return {
    ...selected,
    mode,
    hintsEnabled: mode === "learning" && selected.hintsEnabled,
    coachingEnabled: mode === "learning" && selected.coachingEnabled,
    retriesAllowed: mode === "learning" && selected.retriesAllowed,
  };
}

export function validateSimulationConfig(
  config: SimulationConfig,
): string[] {
  const errors: string[] = [];

  if (config.successThreshold < 0 || config.successThreshold > 100) {
    errors.push("Success threshold must be between 0 and 100.");
  }
  if (config.riskLimit < 0 || config.riskLimit > 100) {
    errors.push("Risk limit must be between 0 and 100.");
  }
  if (config.workforceFloor < 0 || config.workforceFloor > 100) {
    errors.push("Workforce floor must be between 0 and 100.");
  }
  if (config.debtLimit < 0 || config.debtLimit > 100) {
    errors.push("Transformation debt limit must be between 0 and 100.");
  }
  if (
    config.consequenceSeverity < 0.5 ||
    config.consequenceSeverity > 1.5
  ) {
    errors.push("Consequence severity must be between 0.5 and 1.5.");
  }
  if (
    config.mode === "assessment" &&
    (config.hintsEnabled ||
      config.coachingEnabled ||
      config.retriesAllowed)
  ) {
    errors.push("Assessment Mode cannot enable hints, coaching, or retries.");
  }

  return errors;
}

function boundedRange(min: number, max: number) {
  const boundedMin = clamp(min);
  return {
    min: boundedMin,
    max: Math.max(boundedMin, clamp(max)),
  };
}

export interface ReachableScoreRange {
  min: number;
  max: number;
}

/** The value a fraction of the way up a range: 0 is its floor, 1 its ceiling. */
function placeInRange(range: ReachableScoreRange, position: number): number {
  return range.min + (range.max - range.min) * position;
}

export interface ReachableScoreRangeOptions {
  consequenceSeverity?: number;
  /** Probe the exact question variants a run drew instead of sampling seeds. */
  selectedRoundIds?: string[];
}

// Which variant a round draws moves the reachable ceiling by a few points, so
// the estimate samples a fixed seed list and keeps the lowest ceiling it finds.
// Fixed seeds keep the result deterministic, as the rest of the engine is.
const CALIBRATION_SEEDS = [
  "calibration-1",
  "calibration-2",
  "calibration-3",
  "calibration-4",
  "calibration-5",
];

const CALIBRATION_RATIONALE = "Calibration probe decision.";

const PRESET_DIFFICULTY: Record<ThresholdPreset, number> = {
  resilience: 0.75,
  balanced: 0.85,
  growth: 0.92,
};

/** The outcomes of one scenario that thresholds are calibrated against. */
interface ReachableOutcomes {
  score: ReachableScoreRange;
  workforceTrust: ReachableScoreRange;
}

const reachableRangeCache = new WeakMap<
  PlayableScenario,
  Map<string, ReachableOutcomes>
>();

/**
 * The score a state is worth once the effects it has already scheduled arrive.
 * Judging a decision only by the metrics it leaves behind would rank an option
 * that mortgages the next two rounds above one that pays for them, and the
 * probe would then report the wrong end of the range as the best a run can do.
 * Effects due after the last round are left out: they never land in play.
 */
function committedScore(
  state: SimulationState,
  weights: ScoringWeights | undefined,
): number {
  const pending = state.scheduledEffects.filter(
    (effect) => effect.dueRoundIndex < state.maxRounds,
  );
  const settled = pending.reduce(
    (metrics, effect) =>
      applyEffects(
        metrics,
        effect.effects,
        {
          sourceId: effect.sourceId,
          sourceType: "delayed",
          label: effect.label,
          round: state.currentRoundIndex,
        },
        state.configSnapshot.consequenceSeverity,
      ).metrics,
    state.metrics,
  );

  return calculateOverallScore(settled, weights);
}

/**
 * How many partial runs the probe carries forward at each round. One — taking
 * the best-looking option and discarding the rest — is not a good player once
 * options pay off later: on an identical question mix it undershot the true
 * ceiling by as much as 12 points and overshot the floor by as much as 18, and
 * every threshold derived from it was correspondingly easier than its preset
 * difficulty says. Eight matches exhaustive play in every built-in scenario but
 * one, where it lands a single point short, and costs rounds x width x options
 * where searching every path costs 3^rounds.
 */
const PROBE_BEAM_WIDTH = 8;

/**
 * Plays the scenario as well (direction 1) or as badly (direction -1) as a
 * bounded search can, and returns the metrics it ends on. Running the real
 * decision path means delayed effects, cross-dimension interactions, clamping
 * and consequence severity are all accounted for, rather than re-derived here.
 *
 * Partial runs are ranked on committed score, which counts what a decision has
 * already scheduled; keeping the best `PROBE_BEAM_WIDTH` of them is what lets
 * the probe follow a line that costs something now to be worth more later. A
 * beam can still be pruned off the single best path, so the result remains a
 * bound rather than a proof — but a close one, and still on the safe side.
 */
function probeMetrics(
  scenario: PlayableScenario,
  config: SimulationConfig,
  creation: SimulationCreationOptions,
  direction: 1 | -1,
): GameMetrics {
  const weights = scenario.scoringWeights;
  let frontier = [beginSimulation(createSimulation(scenario, config, creation))];

  for (let round = 0; round < scenario.rounds.length; round += 1) {
    const next: SimulationState[] = [];

    for (const state of frontier) {
      const affordable = openOptions(
        resolveScenarioRound(scenario, state, state.currentRoundIndex),
        state.resources.budgetRemaining,
      );

      for (const option of affordable) {
        let taken = submitDecision(state, scenario, {
          optionId: option.id,
          rationale: CALIBRATION_RATIONALE,
        });
        if (taken.phase === "consequence") {
          taken = continueSimulation(taken, scenario);
        }
        next.push(taken);
      }
    }

    if (next.length === 0) break;

    // Ranked once per state rather than inside the comparator: settling the
    // scheduled effects is the expensive half of the probe.
    frontier = next
      .map((state) => ({
        state,
        rank: direction * committedScore(state, weights),
      }))
      .sort((left, right) => right.rank - left.rank)
      .slice(0, PROBE_BEAM_WIDTH)
      .map((entry) => entry.state);
  }

  // The beam is ordered on committed score, which counts effects still to land.
  // A run is judged on the metrics it actually ends with, so choose again.
  return frontier.reduce((chosen, state) =>
    direction * calculateOverallScore(state.metrics, weights) >
    direction * calculateOverallScore(chosen.metrics, weights)
      ? state
      : chosen,
  ).metrics;
}

/**
 * The score and workforce trust a scenario ends on when it is played as badly
 * and as well as it can be.
 *
 * The top of the workforce range is the trust a score-optimal run keeps, not
 * the most a player could hoard by chasing the metric itself: a floor above
 * that would ask a player to choose between two of their own goals.
 */
function probeOutcomes(
  scenario: PlayableScenario,
  config: SimulationConfig,
  creation: SimulationCreationOptions,
): ReachableOutcomes {
  const weights = scenario.scoringWeights;
  const worst = probeMetrics(scenario, config, creation, -1);
  const best = probeMetrics(scenario, config, creation, 1);

  return {
    score: {
      min: calculateOverallScore(worst, weights),
      max: calculateOverallScore(best, weights),
    },
    workforceTrust: {
      min: Math.min(worst.workforceTrust, best.workforceTrust),
      max: best.workforceTrust,
    },
  };
}

function playableRoundIds(
  scenario: PlayableScenario,
  selectedRoundIds?: string[],
): string[] | undefined {
  // Imported runs are untrusted (ADR-0025), so a stored mix that does not match
  // the snapshot falls back to sampling rather than throwing in a render path.
  if (selectedRoundIds?.length !== scenario.rounds.length) return undefined;
  const usable = selectedRoundIds.every((roundId, roundIndex) =>
    getRoundPool(scenario, roundIndex).some((round) => round.id === roundId),
  );
  return usable ? selectedRoundIds : undefined;
}

function estimateReachableOutcomes(
  scenario: PlayableScenario,
  options: ReachableScoreRangeOptions,
): ReachableOutcomes {
  const consequenceSeverity = options.consequenceSeverity ?? 1;
  const exactRounds = playableRoundIds(scenario, options.selectedRoundIds);
  const cacheKey = `${consequenceSeverity}|${exactRounds?.join(",") ?? ""}`;
  const cached = reachableRangeCache.get(scenario)?.get(cacheKey);
  if (cached) return cached;

  const config: SimulationConfig = {
    ...PRESETS.balanced,
    mode: "learning",
    consequenceSeverity,
  };
  let outcomes: ReachableOutcomes;

  if (scenario.rounds.length === 0) {
    const startingScore = calculateOverallScore(
      scenario.startingMetrics,
      scenario.scoringWeights,
    );
    const startingTrust = scenario.startingMetrics.workforceTrust;
    outcomes = {
      score: { min: startingScore, max: startingScore },
      workforceTrust: { min: startingTrust, max: startingTrust },
    };
  } else if (exactRounds) {
    outcomes = probeOutcomes(scenario, config, {
      selectedRoundIds: exactRounds,
    });
  } else {
    const samples = CALIBRATION_SEEDS.map((seed) =>
      probeOutcomes(scenario, config, { seed }),
    );
    const lowest = (pick: (sample: ReachableOutcomes) => number) =>
      Math.min(...samples.map(pick));
    outcomes = {
      score: {
        min: lowest((sample) => sample.score.min),
        max: lowest((sample) => sample.score.max),
      },
      workforceTrust: {
        min: lowest((sample) => sample.workforceTrust.min),
        max: lowest((sample) => sample.workforceTrust.max),
      },
    };
  }

  const perScenario =
    reachableRangeCache.get(scenario) ?? new Map<string, ReachableOutcomes>();
  perScenario.set(cacheKey, outcomes);
  reachableRangeCache.set(scenario, perScenario);

  return outcomes;
}

/**
 * The best and worst overall scores a player can actually reach in a scenario.
 * Thresholds and outcome bands are derived from this rather than from starting
 * metrics, which say nothing about where play can end up.
 */
export function estimateReachableScoreRange(
  scenario: PlayableScenario,
  options: ReachableScoreRangeOptions = {},
): ReachableScoreRange {
  return estimateReachableOutcomes(scenario, options).score;
}

/**
 * The workforce trust a losing and a winning run end with. A floor outside this
 * range cannot separate the two, which is the only thing the goal is there for.
 */
export function estimateReachableWorkforceRange(
  scenario: PlayableScenario,
  options: ReachableScoreRangeOptions = {},
): ReachableScoreRange {
  return estimateReachableOutcomes(scenario, options).workforceTrust;
}

/**
 * Moves a preset's targets onto what the scenario can actually produce, so they
 * sit where the preset's difficulty intends rather than at fixed numbers the
 * scenario may not be able to reach — or may never fall below.
 */
export function calibrateConfigForScenario(
  config: SimulationConfig,
  scenario: PlayableScenario,
): SimulationConfig {
  const reachable = estimateReachableOutcomes(scenario, {
    consequenceSeverity: config.consequenceSeverity,
  });
  const difficulty = PRESET_DIFFICULTY[config.preset];
  // A preset is the app's own recommendation, so it must not land outside the
  // guidance the setup screen warns against. Risk and debt presets are fixed
  // numbers while their guidance follows where the scenario starts, and a
  // preset's consequence severity moves the reachable range the others use.
  const guidance = getScenarioThresholdGuidance(scenario);
  const withinGuidance = (value: number, key: ThresholdKey) =>
    Math.min(Math.max(value, guidance[key].min), guidance[key].max);

  return {
    ...config,
    successThreshold: withinGuidance(
      clamp(placeInRange(reachable.score, difficulty)),
      "successThreshold",
    ),
    workforceFloor: withinGuidance(
      clamp(placeInRange(reachable.workforceTrust, difficulty)),
      "workforceFloor",
    ),
    riskLimit: withinGuidance(config.riskLimit, "riskLimit"),
    debtLimit: withinGuidance(config.debtLimit, "debtLimit"),
  };
}

export function getScenarioThresholdGuidance(
  scenario: PlayableScenario,
): ThresholdGuidance {
  if (scenario.thresholdGuidance) {
    return {
      successThreshold: boundedRange(
        scenario.thresholdGuidance.successThreshold.min,
        scenario.thresholdGuidance.successThreshold.max,
      ),
      riskLimit: boundedRange(
        scenario.thresholdGuidance.riskLimit.min,
        scenario.thresholdGuidance.riskLimit.max,
      ),
      workforceFloor: boundedRange(
        scenario.thresholdGuidance.workforceFloor.min,
        scenario.thresholdGuidance.workforceFloor.max,
      ),
      debtLimit: boundedRange(
        scenario.thresholdGuidance.debtLimit.min,
        scenario.thresholdGuidance.debtLimit.max,
      ),
    };
  }
  const reachable = estimateReachableOutcomes(scenario, {});
  return {
    // The upper half of what play can actually reach: below it a run is not
    // worth passing, above it no decision path exists.
    successThreshold: boundedRange(
      placeInRange(reachable.score, 0.5),
      reachable.score.max,
    ),
    riskLimit: boundedRange(
      scenario.startingMetrics.riskExposure + 10,
      scenario.startingMetrics.riskExposure + 38,
    ),
    workforceFloor: boundedRange(
      placeInRange(reachable.workforceTrust, 0.5),
      reachable.workforceTrust.max,
    ),
    debtLimit: boundedRange(
      scenario.startingMetrics.transformationDebt + 12,
      scenario.startingMetrics.transformationDebt + 42,
    ),
  };
}

export function getThresholdWarnings(
  config: SimulationConfig,
  scenario: PlayableScenario,
): string[] {
  const guidance = getScenarioThresholdGuidance(scenario);
  const warnings: string[] = [];
  const rangeText = (key: ThresholdKey) =>
    `${guidance[key].min}–${guidance[key].max} for ${scenario.title}`;

  if (config.successThreshold < guidance.successThreshold.min) {
    warnings.push(
      `Success threshold is below the recommended ${rangeText("successThreshold")}; the run may be too easy.`,
    );
  } else if (config.successThreshold > guidance.successThreshold.max) {
    warnings.push(
      `Success threshold is above the recommended ${rangeText("successThreshold")} and may be unrealistic.`,
    );
  }
  if (config.riskLimit < guidance.riskLimit.min) {
    warnings.push(
      `Risk limit is stricter than the recommended ${rangeText("riskLimit")} and may be unrealistic.`,
    );
  } else if (config.riskLimit > guidance.riskLimit.max) {
    warnings.push(
      `Risk limit is more permissive than the recommended ${rangeText("riskLimit")}.`,
    );
  }
  if (config.workforceFloor < guidance.workforceFloor.min) {
    warnings.push(
      `Workforce floor is below the recommended ${rangeText("workforceFloor")}.`,
    );
  } else if (config.workforceFloor > guidance.workforceFloor.max) {
    warnings.push(
      `Workforce floor is above the recommended ${rangeText("workforceFloor")} and may be unrealistic.`,
    );
  }
  if (config.debtLimit < guidance.debtLimit.min) {
    warnings.push(
      `Debt limit is stricter than the recommended ${rangeText("debtLimit")} and may be unrealistic.`,
    );
  } else if (config.debtLimit > guidance.debtLimit.max) {
    warnings.push(
      `Debt limit is more permissive than the recommended ${rangeText("debtLimit")}.`,
    );
  }

  return warnings;
}

export function createSimulation(
  scenario: PlayableScenario,
  config: SimulationConfig,
  options: SimulationCreationOptions = {},
): SimulationState {
  const errors = validateSimulationConfig(config);
  if (errors.length > 0) {
    throw new Error(errors.join(" "));
  }

  const resources = {
    budgetRemaining: scenario.startingCapital,
    changeCapacity: 65,
  };
  const metrics = clone(scenario.startingMetrics);
  const seed = options.seed ?? `${scenario.id}:${scenario.version}`;
  const selectedRoundIds =
    options.selectedRoundIds ?? selectScenarioRoundIds(scenario, seed);

  if (selectedRoundIds.length !== scenario.rounds.length) {
    throw new Error("The selected question mix must include every round.");
  }
  selectedRoundIds.forEach((roundId, roundIndex) => {
    if (!getRoundPool(scenario, roundIndex).some((round) => round.id === roundId)) {
      throw new Error("The selected question mix contains an unknown round.");
    }
  });

  return {
    sessionId: makeSessionId(),
    seed,
    selectedRoundIds: [...selectedRoundIds],
    scenarioSnapshot: clone(scenario),
    scenarioId: scenario.id,
    scenarioVersion: scenario.version,
    scenarioTitle: scenario.title,
    phase: "briefing",
    currentRoundIndex: 0,
    maxRounds: scenario.rounds.length,
    configSnapshot: clone(config),
    metrics,
    resources,
    decisions: [],
    contributionLedger: [],
    scheduledEffects: [],
    snapshots: [
      {
        roundIndex: 0,
        label: "Starting state",
        metrics: clone(metrics),
        resources: clone(resources),
      },
    ],
    lastConsequence: null,
    startedAt: new Date().toISOString(),
    completedAt: null,
  };
}

export function beginSimulation(state: SimulationState): SimulationState {
  if (state.phase !== "briefing") return state;
  return { ...state, phase: "active" };
}

/**
 * What a player can choose with this much left. When nothing fits, the least
 * expensive option stays open and takes whatever remains, so spending early
 * costs choices later but never strands a run (ADR-0043).
 */
export function openOptions(
  round: ScenarioRound,
  budgetRemaining: number,
): DecisionOption[] {
  const affordable = round.options.filter(
    (option) => option.budgetCost <= budgetRemaining,
  );
  if (affordable.length > 0) return affordable;
  return [...round.options]
    .sort((left, right) => left.budgetCost - right.budgetCost)
    .slice(0, 1);
}

/** The first stage a changed decision would have left short, if any. */
export function stageShortOfBudget(
  scenario: PlayableScenario,
  state: SimulationState,
  decisionIndex: number,
  replacementOptionId: string,
): number | null {
  let remaining = scenario.startingCapital;
  for (const [index, decision] of state.decisions.entries()) {
    const round = resolveScenarioRound(scenario, state, index);
    const id = index === decisionIndex ? replacementOptionId : decision.optionId;
    const option = openOptions(round, remaining).find(
      (candidate) => candidate.id === id,
    );
    if (!option) return decision.roundSequence;
    remaining = Math.max(0, remaining - option.budgetCost);
  }
  return null;
}

export function submitDecision(
  state: SimulationState,
  scenario: PlayableScenario,
  submission: DecisionSubmission,
): SimulationState {
  if (state.phase !== "active") {
    throw new Error("A decision can only be submitted during an active round.");
  }
  if (submission.rationale.trim().length < 12) {
    throw new Error("Decision rationale must contain at least 12 characters.");
  }
  const round = resolveScenarioRound(
    scenario,
    state,
    state.currentRoundIndex,
  );
  const option = round.options.find(
    (candidate) => candidate.id === submission.optionId,
  );
  if (!option) {
    throw new Error("The selected option is not available in this round.");
  }
  if (!openOptions(round, state.resources.budgetRemaining).includes(option)) {
    throw new Error("The selected option exceeds the remaining budget.");
  }

  const beforeMetrics = clone(state.metrics);
  const immediate = applyEffects(
    state.metrics,
    option.effects,
    {
      sourceId: option.id,
      sourceType: "decision",
      label: option.title,
      round: round.sequence,
    },
    state.configSnapshot.consequenceSeverity,
  );
  const interaction = applyInteractionEffects(
    immediate.metrics,
    round.sequence,
  );
  const appliedEffects = [...immediate.ledger, ...interaction.ledger];
  const resources = {
    ...state.resources,
    budgetRemaining: Math.max(
      0,
      state.resources.budgetRemaining - option.budgetCost,
    ),
  };
  const decision: DecisionRecord = {
    ...submission,
    rationale: submission.rationale.trim(),
    roundId: round.id,
    roundSequence: round.sequence,
    optionTitle: option.title,
    framework: option.framework,
    tags: [...option.tags],
    action: option.action,
    ...(option.reply && { reply: option.reply }),
    submittedAt: new Date().toISOString(),
    beforeMetrics,
    afterMetrics: clone(interaction.metrics),
    appliedEffects,
  };
  const isComplete = state.currentRoundIndex === state.maxRounds - 1;

  return {
    ...state,
    phase: isComplete ? "complete" : "consequence",
    metrics: interaction.metrics,
    resources,
    decisions: [...state.decisions, decision],
    contributionLedger: [...state.contributionLedger, ...appliedEffects],
    scheduledEffects: [
      ...state.scheduledEffects,
      ...scheduleOptionEffects(option, state.currentRoundIndex),
    ],
    snapshots: [
      ...state.snapshots,
      {
        roundIndex: state.currentRoundIndex,
        label: `After round ${round.sequence}`,
        metrics: clone(interaction.metrics),
        resources: clone(resources),
      },
    ],
    lastConsequence: {
      optionId: option.id,
      optionTitle: option.title,
      headline: `${round.stakeholder} response: ${option.tradeoff}`,
      coaching: option.coaching,
      framework: option.framework,
      appliedEffects,
    },
    completedAt: isComplete ? new Date().toISOString() : null,
  };
}

export function continueSimulation(
  state: SimulationState,
  scenario: PlayableScenario,
): SimulationState {
  if (state.phase !== "consequence") {
    throw new Error("The simulation can only continue after a consequence.");
  }

  const nextRoundIndex = state.currentRoundIndex + 1;
  const nextRound = resolveScenarioRound(scenario, state, nextRoundIndex);
  const due = state.scheduledEffects.filter(
    (effect) => effect.dueRoundIndex === nextRoundIndex,
  );
  let metrics = state.metrics;
  const delayedLedger: AppliedEffect[] = [];

  for (const scheduled of due) {
    const result = applyEffects(
      metrics,
      scheduled.effects,
      {
        sourceId: scheduled.sourceId,
        sourceType: "delayed",
        label: scheduled.label,
        round: nextRound.sequence,
      },
      state.configSnapshot.consequenceSeverity,
    );
    metrics = result.metrics;
    delayedLedger.push(...result.ledger);
  }

  return {
    ...state,
    phase: "active",
    currentRoundIndex: nextRoundIndex,
    metrics,
    contributionLedger: [
      ...state.contributionLedger,
      ...delayedLedger,
    ],
    scheduledEffects: state.scheduledEffects.filter(
      (effect) => effect.dueRoundIndex > nextRoundIndex,
    ),
    lastConsequence: null,
  };
}

/**
 * Normalizes any stored weights into a complete per-metric map. Two-group
 * weights saved before 0.2 are expanded by spreading each group's total evenly
 * across its metrics, which reproduces the original score exactly.
 */
export function resolveScoringWeights(
  weights?: ScoringWeights | LegacyScoringWeights | null,
): ScoringWeights {
  if (!weights) return { ...DEFAULT_SCORING_WEIGHTS };
  if ("positiveOutcomes" in weights || "riskAndDebt" in weights) {
    const legacy = weights as LegacyScoringWeights;
    const perPositive =
      (legacy.positiveOutcomes ?? 0) / POSITIVE_METRICS.length;
    const perNegative = (legacy.riskAndDebt ?? 0) / NEGATIVE_METRICS.length;
    const resolved = {} as ScoringWeights;
    POSITIVE_METRICS.forEach((key) => {
      resolved[key] = perPositive;
    });
    NEGATIVE_METRICS.forEach((key) => {
      resolved[key] = perNegative;
    });
    return resolved;
  }
  const perMetric = weights as ScoringWeights;
  const resolved = {} as ScoringWeights;
  (Object.keys(DEFAULT_SCORING_WEIGHTS) as MetricKey[]).forEach((key) => {
    resolved[key] = perMetric[key] ?? 0;
  });
  return resolved;
}

export function calculateOverallScore(
  metrics: GameMetrics,
  weights: ScoringWeights | LegacyScoringWeights = DEFAULT_SCORING_WEIGHTS,
): number {
  const resolved = resolveScoringWeights(weights);
  const keys = Object.keys(resolved) as MetricKey[];
  const totalWeight = keys.reduce((sum, key) => sum + resolved[key], 0);
  if (totalWeight <= 0) return 0;
  const weighted = keys.reduce((sum, key) => {
    const contribution = NEGATIVE_METRICS.includes(key)
      ? 100 - metrics[key]
      : metrics[key];
    return sum + contribution * resolved[key];
  }, 0);
  return clamp(weighted / totalWeight);
}

export function generateExecutiveReport(
  state: SimulationState,
  scenario: PlayableScenario,
): ExecutiveReport {
  const overallScore = calculateOverallScore(
    state.metrics,
    state.scenarioSnapshot.scoringWeights ?? scenario.scoringWeights,
  );
  const reachable = estimateReachableScoreRange(scenario, {
    consequenceSeverity: state.configSnapshot.consequenceSeverity,
    selectedRoundIds: state.selectedRoundIds,
  });
  const goals: GoalAttainmentItem[] = [
    {
      id: "successThreshold",
      label: "Overall readiness",
      actual: overallScore,
      target: state.configSnapshot.successThreshold,
      comparison: "minimum",
      met: overallScore >= state.configSnapshot.successThreshold,
      margin: overallScore - state.configSnapshot.successThreshold,
    },
    {
      id: "riskLimit",
      label: "Risk exposure",
      actual: state.metrics.riskExposure,
      target: state.configSnapshot.riskLimit,
      comparison: "maximum",
      met: state.metrics.riskExposure <= state.configSnapshot.riskLimit,
      margin: state.configSnapshot.riskLimit - state.metrics.riskExposure,
    },
    {
      id: "workforceFloor",
      label: "Workforce trust",
      actual: state.metrics.workforceTrust,
      target: state.configSnapshot.workforceFloor,
      comparison: "minimum",
      met: state.metrics.workforceTrust >= state.configSnapshot.workforceFloor,
      margin: state.metrics.workforceTrust - state.configSnapshot.workforceFloor,
    },
    {
      id: "debtLimit",
      label: "Transformation debt",
      actual: state.metrics.transformationDebt,
      target: state.configSnapshot.debtLimit,
      comparison: "maximum",
      met: state.metrics.transformationDebt <= state.configSnapshot.debtLimit,
      margin: state.configSnapshot.debtLimit - state.metrics.transformationDebt,
    },
  ];
  const metCount = goals.filter((goal) => goal.met).length;
  const moments = state.decisions.map((decision) => {
    const round = findScenarioRoundById(scenario, decision.roundId);
    const option = round?.options.find(
      (candidate) => candidate.id === decision.optionId,
    );

    return {
      round: decision.roundSequence,
      insight: `${decision.optionTitle} emphasized ${decision.framework.toLowerCase()}.`,
      evidence: {
        roundId: decision.roundId,
        optionId: decision.optionId,
        optionTitle: option?.title ?? decision.optionTitle,
        rationale: decision.rationale,
      },
    };
  });

  return {
    overallScore,
    outcomeBand: outcomeBand(overallScore, reachable),
    trajectory: trajectoryFor(state.metrics),
    goalAttainment: {
      metCount,
      total: goals.length,
      allMet: metCount === goals.length,
      goals,
    },
    criticalMoments: moments,
  };
}

export function buildCounterfactual(
  scenario: PlayableScenario,
  config: SimulationConfig,
  decisions: DecisionRecord[],
  decisionIndex: number,
  replacementOptionId: string,
): CounterfactualResult {
  if (!decisions[decisionIndex]) {
    throw new Error("The selected decision does not exist.");
  }

  let alternate = beginSimulation(
    createSimulation(scenario, config, {
      seed: "counterfactual-replay",
      selectedRoundIds: decisions.map((decision) => decision.roundId),
    }),
  );

  decisions.forEach((decision, index) => {
    alternate = submitDecision(alternate, scenario, {
      optionId:
        index === decisionIndex ? replacementOptionId : decision.optionId,
      rationale: decision.rationale,
    });
    if (alternate.phase !== "complete") {
      alternate = continueSimulation(alternate, scenario);
    }
  });

  const originalMetrics = decisions.at(-1)?.afterMetrics ?? scenario.startingMetrics;
  const metricDeltas = (Object.keys(alternate.metrics) as MetricKey[]).reduce(
    (deltas, key) => {
      deltas[key] = alternate.metrics[key] - originalMetrics[key];
      return deltas;
    },
    {} as GameMetrics,
  );

  return {
    changedDecision: {
      round: decisions[decisionIndex].roundSequence,
      originalOptionId: decisions[decisionIndex].optionId,
      replacementOptionId,
    },
    originalScore: calculateOverallScore(
      originalMetrics,
      scenario.scoringWeights,
    ),
    alternateScore: calculateOverallScore(
      alternate.metrics,
      scenario.scoringWeights,
    ),
    metricDeltas,
    alternateState: {
      ...alternate,
      sessionId: "counterfactual",
      startedAt: "deterministic-replay",
      completedAt: alternate.completedAt ? "deterministic-replay" : null,
      decisions: alternate.decisions.map((decision) => ({
        ...decision,
        submittedAt: "deterministic-replay",
      })),
    },
  };
}

// Transitional aliases retained for locally saved 0.1 sessions.
export type GameState = SimulationState;
