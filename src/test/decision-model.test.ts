import { describe, expect, it } from "vitest";
import * as engineModule from "../engine";
import { DEFAULT_SCORING_WEIGHTS } from "../engine";
import { MOVABLE_DATES } from "../scenario-deadlines";
import { builtInScenarios } from "../scenario-packs";
import type {
  DecisionOption,
  MetricEffect,
  PlayableScenario,
} from "../scenario";

type Metrics = PlayableScenario["startingMetrics"];

const isMovable = (text: string) =>
  Object.values(MOVABLE_DATES).flat().includes(text);

type DecisionModelApi = {
  createConfigPreset: (
    preset: string,
    mode: "learning" | "assessment",
  ) => Record<string, unknown>;
  calibrateConfigForScenario: (
    config: Record<string, unknown>,
    scenario: PlayableScenario,
  ) => Record<string, unknown>;
  createSimulation: (
    scenario: PlayableScenario,
    config: Record<string, unknown>,
    options?: { seed?: string; selectedRoundIds?: string[] },
  ) => any;
  selectScenarioRoundIds: (scenario: PlayableScenario, seed: string) => string[];
  beginSimulation: (state: any) => any;
  submitDecision: (
    state: any,
    scenario: PlayableScenario,
    submission: { optionId: string; rationale: string },
  ) => any;
  continueSimulation: (state: any, scenario: PlayableScenario) => any;
  resolveScenarioRound: (
    scenario: PlayableScenario,
    state: any,
    roundIndex: number,
  ) => { options: DecisionOption[] };
  calculateOverallScore: (
    metrics: Metrics,
    weights?: Record<string, number>,
  ) => number;
};

const engine = engineModule as unknown as DecisionModelApi;

const RATIONALE = "Decision model probe rationale for this round.";

/**
 * The three option archetypes every generated question offers. Silicon Horizon
 * is hand-authored and does not follow the pattern, so the strategy tests below
 * run against the generated packs.
 */
type Archetype = "speed" | "foundation" | "balanced";

/** The hand-authored scenarios do not build from the shared option contract. */
const HAND_AUTHORED = ["silicon-horizon", "professional-services-billable-hour"];

const generatedPacks = builtInScenarios.filter(
  (scenario) => !HAND_AUTHORED.includes(scenario.id),
);

function archetypeOf(option: DecisionOption): Archetype {
  if (option.tags.includes("speed")) return "speed";
  if (option.tags.includes("foundation")) return "foundation";
  return "balanced";
}

const NEGATIVE_METRICS: (keyof Metrics)[] = [
  "riskExposure",
  "transformationDebt",
];

/**
 * The engine's score without its final rounding. The margins between strategies
 * here are often under a point, and a rounded score reports those as ties.
 */
function exactScore(
  metrics: Metrics,
  weights: Record<string, number> = DEFAULT_SCORING_WEIGHTS,
): number {
  const keys = Object.keys(weights) as (keyof Metrics)[];
  const total = keys.reduce((sum, key) => sum + weights[key], 0);
  return (
    keys.reduce(
      (sum, key) =>
        sum +
        (NEGATIVE_METRICS.includes(key) ? 100 - metrics[key] : metrics[key]) *
          weights[key],
      0,
    ) / total
  );
}

function calibratedConfig(scenario: PlayableScenario) {
  return engine.calibrateConfigForScenario(
    engine.createConfigPreset("balanced", "learning"),
    scenario,
  );
}

/**
 * Plays a whole scenario, choosing each round's option by archetype, and scores
 * the result. `weights` defaults to the scenario's own scorecard; pass the
 * platform default to ask what the engine does independently of what a
 * particular board happens to count.
 */
function playArchetypes(
  scenario: PlayableScenario,
  archetypeFor: (roundIndex: number) => Archetype,
  weights: Record<string, number> | undefined = scenario.scoringWeights,
  openingRoundId?: string,
): number {
  const seed = "decision-model-suite";
  const drawn = engine.selectScenarioRoundIds(scenario, seed);
  let state = engine.beginSimulation(
    engine.createSimulation(scenario, calibratedConfig(scenario), {
      seed,
      selectedRoundIds: openingRoundId
        ? [openingRoundId, ...drawn.slice(1)]
        : drawn,
    }),
  );

  for (let round = 0; round < scenario.rounds.length; round += 1) {
    const options = engineModule.openOptions(
      engineModule.resolveScenarioRound(scenario, state, state.currentRoundIndex),
      state.resources.budgetRemaining,
    );
    const wanted = archetypeFor(round);
    const chosen =
      options.find((option) => archetypeOf(option) === wanted) ?? options[0];
    state = engine.submitDecision(state, scenario, {
      optionId: chosen.id,
      rationale: RATIONALE,
    });
    if (state.phase === "consequence") {
      state = engine.continueSimulation(state, scenario);
    }
  }

  return exactScore(state.metrics, weights);
}

const always = (archetype: Archetype) => () => archetype;
/** Foundation work for `build` rounds, one scale decision, then consolidate. */
const buildThenScale =
  (build: number) =>
  (round: number): Archetype =>
    round < build ? "foundation" : round === build ? "speed" : "balanced";
/** The same run with a bounded commitment where the scale decision was. */
const buildThenCommit =
  (build: number) =>
  (round: number): Archetype =>
    round < build ? "foundation" : "balanced";

/** What the one scale decision is worth taken at each round of a scenario. */
function scaleWorthPerRound(scenario: PlayableScenario): number[] {
  return scenario.rounds.map(
    (_round, index) =>
      playArchetypes(scenario, buildThenScale(index)) -
      playArchetypes(scenario, buildThenCommit(index)),
  );
}

/** The highest score any sequence of decisions reaches. */
function bestPathScore(scenario: PlayableScenario): number {
  const config = calibratedConfig(scenario);
  let best = -Infinity;

  const walk = (state: any) => {
    if (state.phase === "complete") {
      best = Math.max(best, exactScore(state.metrics, scenario.scoringWeights));
      return;
    }
    for (const option of engineModule.openOptions(
      engineModule.resolveScenarioRound(scenario, state, state.currentRoundIndex),
      state.resources.budgetRemaining,
    )) {
      let next = engine.submitDecision(state, scenario, {
        optionId: option.id,
        rationale: RATIONALE,
      });
      if (next.phase === "consequence") {
        next = engine.continueSimulation(next, scenario);
      }
      walk(next);
    }
  };

  walk(
    engine.beginSimulation(
      engine.createSimulation(scenario, config, { seed: "decision-model-suite" }),
    ),
  );
  return best;
}

/** What an organization has already built to carry a decision (ADR-0028). */
const ABSORPTION_ONSET = 40;
const foundationAtStart = (scenario: PlayableScenario) =>
  (scenario.startingMetrics.governanceMaturity +
    scenario.startingMetrics.technicalResilience) /
  2;

/** Applies one option to a chosen starting state and returns its metric delta. */
function deltaFrom(
  startingMetrics: Metrics,
  effects: MetricEffect[],
  metric: keyof Metrics,
): number {
  const scenario: PlayableScenario = {
    id: "decision-model-probe",
    version: "1.0.0",
    title: "Decision model probe",
    industry: "Test",
    summary: "",
    mandate: "",
    constraints: [],
    stages: [{ id: "only", title: "Only stage" }],
    maxTurns: 1,
    apPerTurn: 1,
    startingCapital: 1_000_000,
    startingMetrics,
    rounds: [
      {
        id: "only",
        sequence: 1,
        title: "Only stage",
        decision: "Choose.",
        tension: "None",
        stakeholder: "CEO",
        briefing: "Probe.",
        evidence: [],
        options: [
          {
            id: "probe-option",
            title: "Probe option",
            summary: "",
            tradeoff: "",
            budgetCost: 0,
            effects,
            tags: [],
            framework: "",
            coaching: "",
            action: "",
          },
        ],
      },
    ],
    roundVariants: {},
  };
  const state = engine.beginSimulation(
    engine.createSimulation(
      scenario,
      engine.createConfigPreset("balanced", "learning"),
    ),
  );
  const next = engine.submitDecision(state, scenario, {
    optionId: "probe-option",
    rationale: RATIONALE,
  });

  return next.metrics[metric] - startingMetrics[metric];
}

const midMetrics: Metrics = {
  valueOutlook: 50,
  deliveryMomentum: 50,
  workforceTrust: 50,
  riskExposure: 40,
  governanceMaturity: 40,
  technicalResilience: 40,
  leadershipAlignment: 50,
  transformationDebt: 40,
};

describe("state-dependent option value", () => {
  it("returns less from investing in a dimension that is already strong", () => {
    const effects: MetricEffect[] = [{ metric: "valueOutlook", delta: 10 }];

    expect(deltaFrom(midMetrics, effects, "valueOutlook")).toBe(10);
    expect(
      deltaFrom({ ...midMetrics, valueOutlook: 88 }, effects, "valueOutlook"),
    ).toBeLessThan(10);
    expect(
      deltaFrom({ ...midMetrics, valueOutlook: 88 }, effects, "valueOutlook"),
    ).toBeGreaterThan(0);
  });

  it("absorbs new risk into governance and technical resilience", () => {
    const effects: MetricEffect[] = [{ metric: "riskExposure", delta: 10 }];
    // Resilience is held below 60 so the existing governance-plus-resilience
    // interaction rule cannot supply the difference this test is looking for.
    const strongFoundation = {
      ...midMetrics,
      governanceMaturity: 95,
      technicalResilience: 55,
    };

    expect(deltaFrom(midMetrics, effects, "riskExposure")).toBe(10);
    expect(deltaFrom(strongFoundation, effects, "riskExposure")).toBeLessThan(
      10,
    );
    expect(deltaFrom(strongFoundation, effects, "riskExposure")).toBeGreaterThan(
      0,
    );
  });
});

/** Every question a scenario can draw, base rounds and pool variants alike. */
function everyQuestion(scenario: PlayableScenario) {
  return scenario.stages.flatMap((stage, index) => [
    scenario.rounds[index],
    ...(scenario.roundVariants[stage.id] ?? []),
  ]);
}

/** An option's immediate effects, ordered so equal decisions compare equal. */
function vectorOf(option: DecisionOption): string {
  return option.effects
    .map((effect) => `${effect.metric}:${effect.delta}`)
    .sort()
    .join("|");
}

describe("decision structure of the generated scenarios", () => {
  it("makes the same exposure cost more where nothing has been built to carry it", () => {
    const exposure: MetricEffect[] = [{ metric: "riskExposure", delta: 10 }];
    const postureOf = (id: string) =>
      generatedPacks.find((scenario) => scenario.id === id)!.startingMetrics;

    expect(
      deltaFrom(postureOf("financial-services-governance"), exposure, "riskExposure"),
    ).toBeLessThan(
      deltaFrom(postureOf("startup-ai-native-growth"), exposure, "riskExposure"),
    );
  });

  it("gives every stage its own decision rather than repeating one set", () => {
    generatedPacks.forEach((scenario) => {
      const perStage = scenario.stages.map((_stage, index) =>
        scenario.rounds[index].options.map(vectorOf).join(" / "),
      );

      expect(new Set(perStage).size).toBe(scenario.stages.length);
    });
  });

  it("offers far more distinct decisions than the archetypes it builds from", () => {
    const vectors = new Set(
      generatedPacks.flatMap((scenario) =>
        everyQuestion(scenario).flatMap((round) => round.options.map(vectorOf)),
      ),
    );

    expect(vectors.size).toBeGreaterThanOrEqual(50);
  });

  // The decisions being distinct is worth nothing if the player cannot tell
  // them apart: two options that score differently must not read identically.
  it("gives a decision that scores differently a description that reads differently", () => {
    const vectorsByTitle = new Map<string, Set<string>>();

    builtInScenarios.forEach((scenario) => {
      everyQuestion(scenario).forEach((round) => {
        round.options.forEach((option) => {
          // The same move may pay under a real deadline and cost under a false
          // one: there the evidence reads differently, not the option.
          const date = round.evidence.find((item) => item.title === "The date");
          const key = date
            ? `${option.title} (${isMovable(date.detail) ? "movable" : "fixed"} date)`
            : option.title;
          const seen = vectorsByTitle.get(key) ?? new Set<string>();
          seen.add(vectorOf(option));
          vectorsByTitle.set(key, seen);
        });
      });
    });

    const reused = [...vectorsByTitle.entries()]
      .filter(([, vectors]) => vectors.size > 1)
      .map(([title, vectors]) => `${title} (${vectors.size} decisions)`);

    expect(reused).toEqual([]);
  });

  // The engine constants in ADR-0028 and the beam width in ADR-0032 were tuned
  // against one hand-authored scenario. A second only tests whether they
  // generalize if it is a genuinely different shape — a sibling built to the
  // same proportions would confirm nothing.
  it("holds two hand-authored scenarios that are not the same shape", () => {
    const authored = HAND_AUTHORED.map(
      (id) => builtInScenarios.find((scenario) => scenario.id === id)!,
    );
    expect(authored).toHaveLength(2);

    const [reference, sibling] = authored;
    expect(sibling.stages.length).not.toBe(reference.stages.length);

    // One starts with something built to absorb exposure; the other does not,
    // which is the condition ADR-0028's absorption rule turns on.
    expect(foundationAtStart(reference)).toBeGreaterThanOrEqual(
      ABSORPTION_ONSET,
    );
    expect(foundationAtStart(sibling)).toBeLessThan(ABSORPTION_ONSET);
  });

  it("offers a move that buys speed with capability the company no longer owns", () => {
    const partnerMoves = generatedPacks.flatMap((scenario) =>
      everyQuestion(scenario)
        .flatMap((round) => round.options)
        .filter((option) => {
          const delta = (metric: MetricEffect["metric"]) =>
            option.effects.find((effect) => effect.metric === metric)?.delta ?? 0;
          return (
            delta("deliveryMomentum") > 0 &&
            delta("technicalResilience") < 0 &&
            delta("riskExposure") <= 0
          );
        }),
    );

    expect(partnerMoves.length).toBeGreaterThan(0);
  });

  it("offers a move that gives up value and momentum to clear debt", () => {
    const redirectMoves = generatedPacks.flatMap((scenario) =>
      everyQuestion(scenario)
        .flatMap((round) => round.options)
        .filter((option) => {
          const delta = (metric: MetricEffect["metric"]) =>
            option.effects.find((effect) => effect.metric === metric)?.delta ?? 0;
          return (
            delta("valueOutlook") < 0 &&
            delta("deliveryMomentum") < 0 &&
            delta("transformationDebt") < 0
          );
        }),
    );

    expect(redirectMoves.length).toBeGreaterThan(0);
  });

  it("gives every generated option a second-order consequence", () => {
    generatedPacks.forEach((scenario) => {
      const options = scenario.stages.flatMap((stage, index) =>
        [
          scenario.rounds[index],
          ...(scenario.roundVariants[stage.id] ?? []),
        ].flatMap((round) => round.options),
      );

      expect(options.length).toBeGreaterThan(0);
      options.forEach((option) => {
        expect(option.delayedEffects ?? []).not.toHaveLength(0);
      });
    });
  });

  it("leaves no single archetype as the winning strategy", () => {
    generatedPacks.forEach((scenario) => {
      const fixedBest = Math.max(
        playArchetypes(scenario, always("balanced")),
        playArchetypes(scenario, always("foundation")),
        playArchetypes(scenario, always("speed")),
      );

      expect(bestPathScore(scenario)).toBeGreaterThan(fixedBest);
    });
  });

  it("makes scaling wrong in the opening round of an unprepared organization", () => {
    const unprepared = generatedPacks.filter(
      (scenario) => foundationAtStart(scenario) < ABSORPTION_ONSET,
    );

    expect(unprepared.length).toBeGreaterThan(0);
    unprepared.forEach((scenario) => {
      // Scored on the platform's flat scorecard rather than the scenario's own.
      // This is a claim about the engine — exposure an organization cannot
      // absorb costs more than it returns — and a board that counts only what
      // scaling delivers can still make the same decision pay (ADR-0030). It
      // is also a claim about an opening with no deadline, since a deadline is
      // the reason moving early can be right (ADR-0039).
      const drawn = engine.selectScenarioRoundIds(scenario, "decision-model-suite")[0];
      const opening = /-(evidence|external-shift|accountability)$/.test(drawn)
        ? scenario.rounds[0].id
        : drawn;
      expect([
        scenario.id,
        playArchetypes(scenario, buildThenScale(0), DEFAULT_SCORING_WEIGHTS, opening) <
          playArchetypes(scenario, buildThenCommit(0), DEFAULT_SCORING_WEIGHTS, opening),
      ]).toEqual([scenario.id, true]);
    });
  });

  it("puts the moment to scale in a different place in different organizations", () => {
    const bestRounds = generatedPacks.map((scenario) => {
      const worth = scaleWorthPerRound(scenario);
      return worth.indexOf(Math.max(...worth));
    });

    expect(new Set(bestRounds).size).toBeGreaterThanOrEqual(3);
  });
});
