/**
 * Reports whether the decisions in a scenario are worth making: which fixed
 * strategy each scenario rewards, whether any archetype wins on its own, and
 * how much a scale decision is worth at each round of the run.
 *
 *   npx vite-node tools/decision-structure.mts
 *   npx vite-node tools/decision-structure.mts legacy-transformation
 *
 * See tools/README.md. Not part of the build. A test runs it on one scenario.
 */
import {
  DEFAULT_SCORING_WEIGHTS,
  beginSimulation,
  calibrateConfigForScenario,
  continueSimulation,
  createConfigPreset,
  createSimulation,
  openOptions,
  resolveScenarioRound,
  submitDecision,
} from "../src/engine.ts";
import { builtInScenarios } from "../src/scenario-packs.ts";
import type { DecisionOption, PlayableScenario } from "../src/scenario.ts";

const SEED = "content-analysis";
const RATIONALE = "Content analysis rationale for this round.";
const NEGATIVE = ["riskExposure", "transformationDebt"];

type Archetype = "speed" | "foundation" | "balanced";

const archetypeOf = (option: DecisionOption): Archetype =>
  option.tags.includes("speed")
    ? "speed"
    : option.tags.includes("foundation")
      ? "foundation"
      : "balanced";

/** Unrounded score, so margins under a point stay visible. */
function exactScore(metrics: any, weights: any = DEFAULT_SCORING_WEIGHTS) {
  const keys = Object.keys(weights);
  const total = keys.reduce((sum, key) => sum + weights[key], 0);
  return (
    keys.reduce(
      (sum, key) =>
        sum +
        (NEGATIVE.includes(key) ? 100 - metrics[key] : metrics[key]) *
          weights[key],
      0,
    ) / total
  );
}

function configFor(scenario: PlayableScenario) {
  return calibrateConfigForScenario(
    createConfigPreset("balanced", "learning"),
    scenario,
  );
}

/** What a player could still choose here with the money they have left. */
const affordable = (scenario: PlayableScenario, state: any) =>
  openOptions(
    resolveScenarioRound(scenario, state, state.currentRoundIndex),
    state.resources.budgetRemaining,
  );

function play(scenario: PlayableScenario, plan: (round: number) => Archetype) {
  let state = beginSimulation(
    createSimulation(scenario, configFor(scenario), { seed: SEED }),
  );

  for (let round = 0; round < scenario.rounds.length; round += 1) {
    const options = affordable(scenario, state);
    const chosen =
      options.find((option) => archetypeOf(option) === plan(round)) ??
      options[0];
    state = submitDecision(state, scenario, {
      optionId: chosen.id,
      rationale: RATIONALE,
    });
    if (state.phase === "consequence") {
      state = continueSimulation(state, scenario);
    }
  }

  return exactScore(state.metrics, scenario.scoringWeights);
}

/** Walks all 3^rounds paths and returns the best one, as an archetype string. */
function bestPath(scenario: PlayableScenario) {
  let best = -Infinity;
  let path = "";

  const walk = (state: any, sofar: string) => {
    if (state.phase === "complete") {
      const score = exactScore(state.metrics, scenario.scoringWeights);
      if (score > best) {
        best = score;
        path = sofar;
      }
      return;
    }
    for (const option of affordable(scenario, state)) {
      let next = submitDecision(state, scenario, {
        optionId: option.id,
        rationale: RATIONALE,
      });
      if (next.phase === "consequence") next = continueSimulation(next, scenario);
      walk(next, sofar + archetypeOf(option)[0]);
    }
  };

  walk(
    beginSimulation(createSimulation(scenario, configFor(scenario), { seed: SEED })),
    "",
  );
  return { path, score: best };
}

const wanted = process.argv[2];
const scenarios = wanted
  ? builtInScenarios.filter((scenario) => scenario.id === wanted)
  : builtInScenarios;

if (scenarios.length === 0) {
  console.error(`No built-in scenario with id "${wanted}".`);
  process.exit(1);
}

const always = (archetype: Archetype) => () => archetype;
/** Foundation for `build` rounds, one scale decision, then consolidate. */
const buildThenScale =
  (build: number) =>
  (round: number): Archetype =>
    round < build ? "foundation" : round === build ? "speed" : "balanced";
const buildThenCommit =
  (build: number) =>
  (round: number): Archetype =>
    round < build ? "foundation" : "balanced";

let optionCount = 0;
let withDelayed = 0;
// How many genuinely different decisions the questions reduce to. 408 questions
// built from nine option templates were only ever nine decisions; see ADR-0030.
const distinctVectors = new Set<string>();

for (const scenario of scenarios) {
  const rounds = scenario.rounds.length;
  const fixed = {
    balanced: play(scenario, always("balanced")),
    foundation: play(scenario, always("foundation")),
    speed: play(scenario, always("speed")),
  };
  const fixedBest = Math.max(...Object.values(fixed));
  const sequenced = Array.from({ length: rounds }, (_value, index) =>
    play(scenario, buildThenScale(index)),
  );
  // What one scale decision is worth at each round, against the same run with a
  // bounded commitment there instead. A scenario should have both positive and
  // negative rounds; where they fall depends on its real and movable deadlines.
  const scaleMargin = Array.from({ length: rounds }, (_value, index) =>
    (
      play(scenario, buildThenScale(index)) -
      play(scenario, buildThenCommit(index))
    ).toFixed(2),
  );
  const best = bestPath(scenario);

  for (const stage of scenario.stages) {
    const index = scenario.stages.indexOf(stage);
    for (const round of [
      scenario.rounds[index],
      ...(scenario.roundVariants[stage.id] ?? []),
    ]) {
      optionCount += round.options.length;
      withDelayed += round.options.filter(
        (option) => (option.delayedEffects ?? []).length > 0,
      ).length;
      for (const option of round.options) {
        distinctVectors.add(
          option.effects
            .map((effect) => `${effect.metric}:${effect.delta}`)
            .sort()
            .join("|"),
        );
      }
    }
  }

  console.log(
    [
      scenario.title,
      `  fixed:      balanced=${fixed.balanced.toFixed(1)} foundation=${fixed.foundation.toFixed(1)} speed=${fixed.speed.toFixed(1)}`,
      `  sequenced:  best=${Math.max(...sequenced).toFixed(1)} (beats every fixed strategy by ${(Math.max(...sequenced) - fixedBest).toFixed(2)})`,
      `  scale worth: [${scaleMargin.join(", ")}] per round`,
      `  best path:  ${best.path} = ${best.score.toFixed(1)}`,
    ].join("\n"),
  );
}

console.log(
  `\n${withDelayed} of ${optionCount} options carry a second-order consequence.` +
    `\n${optionCount} options reduce to ${distinctVectors.size} distinct decisions.`,
);
