/**
 * Reports what each scenario calibrates to: the score and workforce-trust
 * ranges play can actually reach, the thresholds derived from them for each
 * preset, and which goals the best and worst possible runs meet.
 *
 *   npx vite-node tools/calibration-report.mts
 *   npx vite-node tools/calibration-report.mts legacy-transformation
 *
 * See tools/README.md. Not part of the build. A test runs it on one scenario.
 */
import {
  beginSimulation,
  calculateOverallScore,
  calibrateConfigForScenario,
  continueSimulation,
  createConfigPreset,
  createSimulation,
  estimateReachableScoreRange,
  estimateReachableWorkforceRange,
  generateExecutiveReport,
  openOptions,
  resolveScenarioRound,
  submitDecision,
} from "../src/engine.ts";
import { builtInScenarios } from "../src/scenario-packs.ts";
import type { PlayableScenario } from "../src/scenario.ts";

const SEED = "calibration-report";
const RATIONALE = "Calibration report rationale for this round.";

/** What a player could still choose here with the money they have left. */
const affordable = (scenario: PlayableScenario, state: any) =>
  openOptions(
    resolveScenarioRound(scenario, state, state.currentRoundIndex),
    state.resources.budgetRemaining,
  );

/** The genuinely best and worst runs: every path, not a greedy approximation. */
function extremes(scenario: PlayableScenario, config: any) {
  let best: any = null;
  let worst: any = null;
  const scoreOf = (state: any) =>
    calculateOverallScore(state.metrics, scenario.scoringWeights);

  const walk = (state: any) => {
    if (state.phase === "complete") {
      if (!best || scoreOf(state) > scoreOf(best)) best = state;
      if (!worst || scoreOf(state) < scoreOf(worst)) worst = state;
      return;
    }
    for (const option of affordable(scenario, state)) {
      let next = submitDecision(state, scenario, {
        optionId: option.id,
        rationale: RATIONALE,
      });
      if (next.phase === "consequence") next = continueSimulation(next, scenario);
      walk(next);
    }
  };

  walk(beginSimulation(createSimulation(scenario, config, { seed: SEED })));
  return { best, worst };
}

const wanted = process.argv[2];
const scenarios = wanted
  ? builtInScenarios.filter((scenario) => scenario.id === wanted)
  : builtInScenarios;

if (scenarios.length === 0) {
  console.error(`No built-in scenario with id "${wanted}".`);
  process.exit(1);
}

for (const scenario of scenarios) {
  const presets = (["resilience", "balanced", "growth"] as const).map((preset) => {
    const config = calibrateConfigForScenario(
      createConfigPreset(preset, "learning"),
      scenario,
    );
    const range = estimateReachableScoreRange(scenario, {
      consequenceSeverity: config.consequenceSeverity,
    });
    return `${preset.padEnd(10)} reachable=[${range.min}..${range.max}] success=${config.successThreshold} workforce=${config.workforceFloor}`;
  });

  const balanced = calibrateConfigForScenario(
    createConfigPreset("balanced", "learning"),
    scenario,
  );
  const { best, worst } = extremes(scenario, balanced);
  const bestReport = generateExecutiveReport(best, scenario);
  const worstReport = generateExecutiveReport(worst, scenario);
  const missed = bestReport.goalAttainment.goals
    .filter((goal) => !goal.met)
    .map((goal) => `${goal.id} ${goal.actual}/${goal.target}`);
  const workforce = estimateReachableWorkforceRange(scenario);

  console.log(
    [
      scenario.title,
      ...presets.map((line) => `  ${line}`),
      `  workforce trust reachable=[${workforce.min}..${workforce.max}]`,
      `  best  ${bestReport.overallScore} "${bestReport.outcomeBand}" goals ${bestReport.goalAttainment.metCount}/${bestReport.goalAttainment.total}${missed.length ? ` missed ${missed.join(", ")}` : ""}`,
      `  worst ${worstReport.overallScore} "${worstReport.outcomeBand}" goals ${worstReport.goalAttainment.metCount}/${worstReport.goalAttainment.total}`,
    ].join("\n"),
  );
}
