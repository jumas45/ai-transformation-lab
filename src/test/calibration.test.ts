import { describe, expect, it } from "vitest";
import * as engineModule from "../engine";
import { builtInScenarios } from "../scenario-packs";
import type { DecisionOption, PlayableScenario } from "../scenario";

type ScoreRange = { min: number; max: number };

type CalibrationApi = {
  estimateReachableScoreRange: (
    scenario: PlayableScenario,
    options?: { consequenceSeverity?: number; selectedRoundIds?: string[] },
  ) => ScoreRange;
  estimateReachableWorkforceRange: (
    scenario: PlayableScenario,
    options?: { consequenceSeverity?: number; selectedRoundIds?: string[] },
  ) => ScoreRange;
  calibrateConfigForScenario: (
    config: Record<string, unknown>,
    scenario: PlayableScenario,
  ) => Record<string, unknown>;
  createConfigPreset: (
    preset: string,
    mode: "learning" | "assessment",
  ) => Record<string, unknown>;
  getScenarioThresholdGuidance: (
    scenario: PlayableScenario,
  ) => Record<string, ScoreRange>;
  getThresholdWarnings: (
    config: Record<string, unknown>,
    scenario: PlayableScenario,
  ) => string[];
  createSimulation: (
    scenario: PlayableScenario,
    config: Record<string, unknown>,
    options?: { seed?: string; selectedRoundIds?: string[] },
  ) => any;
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
    metrics: Record<string, number>,
    weights?: Record<string, number>,
  ) => number;
  generateExecutiveReport: (state: any, scenario: PlayableScenario) => any;
};

const engine = engineModule as unknown as CalibrationApi;

const PROBE_SEED = "calibration-suite";

/**
 * Which question variants a run draws changes what best play can reach, so a
 * property checked on one seed is not checked. The goals were once met on this
 * file's seed and missed on another.
 */
const GOAL_SEEDS = [PROBE_SEED, "calibration-report", "calibration-3"];

const extremePlayCache = new Map<string, { best: any; worst: any }>();

/**
 * Walks every decision path a scenario allows and keeps the highest- and
 * lowest-scoring end state. Exhaustive rather than greedy: with second-order
 * consequences in the content, a round-by-round choice is no longer a good
 * player in either direction, and "best play" in these tests has to mean the
 * best there is. Memoized because the walk is the expensive part of this file.
 */
function extremePlay(
  scenario: PlayableScenario,
  config: Record<string, unknown>,
  seed: string = PROBE_SEED,
) {
  const cached = extremePlayCache.get(`${scenario.id}|${seed}`);
  if (cached) return cached;

  let best: any = null;
  let worst: any = null;

  const walk = (state: any) => {
    if (state.phase === "complete") {
      const score = engine.calculateOverallScore(
        state.metrics,
        scenario.scoringWeights,
      );
      if (
        !best ||
        score >
          engine.calculateOverallScore(best.metrics, scenario.scoringWeights)
      ) {
        best = state;
      }
      if (
        !worst ||
        score <
          engine.calculateOverallScore(worst.metrics, scenario.scoringWeights)
      ) {
        worst = state;
      }
      return;
    }

    for (const option of engineModule.openOptions(
      engineModule.resolveScenarioRound(scenario, state, state.currentRoundIndex),
      state.resources.budgetRemaining,
    )) {
      let next = engine.submitDecision(state, scenario, {
        optionId: option.id,
        rationale: "Calibration probe rationale for this round.",
      });
      if (next.phase === "consequence") {
        next = engine.continueSimulation(next, scenario);
      }
      walk(next);
    }
  };

  walk(
    engine.beginSimulation(engine.createSimulation(scenario, config, { seed })),
  );

  const result = { best, worst };
  extremePlayCache.set(`${scenario.id}|${seed}`, result);
  return result;
}

describe("scenario calibration", () => {
  it("estimates a reachable score range that best play cannot exceed", () => {
    builtInScenarios.forEach((scenario) => {
      const range = engine.estimateReachableScoreRange(scenario);

      expect(range.min).toBeLessThan(range.max);
      expect(range.max).toBeLessThanOrEqual(100);
      expect(range.min).toBeGreaterThanOrEqual(0);
    });
  });

  // The estimate exists to say what play can actually reach, so the number it
  // reports has to be that number. A round-by-round probe is not a good player
  // once options pay off later: on the same question mix it undershot the true
  // ceiling by up to 12 points and overshot the floor by up to 18, which makes
  // every threshold derived from it easier than its preset difficulty says.
  it("estimates a range that matches what exhaustive play actually reaches", () => {
    builtInScenarios.forEach((scenario) => {
      const config = engine.calibrateConfigForScenario(
        engine.createConfigPreset("balanced", "learning"),
        scenario,
      );
      const { selectedRoundIds } = engine.createSimulation(scenario, config, {
        seed: PROBE_SEED,
      });
      const range = engine.estimateReachableScoreRange(scenario, {
        consequenceSeverity: config.consequenceSeverity as number,
        selectedRoundIds,
      });
      const scoreOf = (state: any) =>
        engine.calculateOverallScore(state.metrics, scenario.scoringWeights);
      const played = extremePlay(scenario, config);

      // One point of slack: a bounded search can still be pruned off the
      // single best path, and being one point conservative is harmless. The
      // estimate must never be optimistic, so neither gap may go negative.
      const ceilingGap = scoreOf(played.best) - range.max;
      const floorGap = range.min - scoreOf(played.worst);

      expect(ceilingGap, `${scenario.id} ceiling`).toBeGreaterThanOrEqual(0);
      expect(ceilingGap, `${scenario.id} ceiling`).toBeLessThanOrEqual(1);
      expect(floorGap, `${scenario.id} floor`).toBeGreaterThanOrEqual(0);
      expect(floorGap, `${scenario.id} floor`).toBeLessThanOrEqual(1);
    });
  });

  it("recommends only success thresholds the scenario can actually reach", () => {
    builtInScenarios.forEach((scenario) => {
      const guidance = engine.getScenarioThresholdGuidance(scenario);
      const reachable = engine.estimateReachableScoreRange(scenario);

      expect(guidance.successThreshold.max).toBeLessThanOrEqual(reachable.max);
      expect(guidance.successThreshold.min).toBeGreaterThan(reachable.min);
    });
  });

  it("warns when a configured success threshold is out of reach", () => {
    builtInScenarios.forEach((scenario) => {
      const unreachable = {
        ...engine.createConfigPreset("balanced", "learning"),
        successThreshold:
          engine.estimateReachableScoreRange(scenario).max + 1,
      };

      expect(
        engine
          .getThresholdWarnings(unreachable, scenario)
          .some((warning) => warning.includes("Success threshold")),
      ).toBe(true);
    });
  });

  it("calibrates every preset into the reachable range", () => {
    (["balanced", "growth", "resilience"] as const).forEach((preset) => {
      builtInScenarios.forEach((scenario) => {
        const calibrated = engine.calibrateConfigForScenario(
          engine.createConfigPreset(preset, "learning"),
          scenario,
        );
        const reachable = engine.estimateReachableScoreRange(scenario, {
          consequenceSeverity: calibrated.consequenceSeverity as number,
        });

        expect(calibrated.successThreshold).toBeLessThanOrEqual(reachable.max);
        expect(calibrated.successThreshold).toBeGreaterThan(reachable.min);
      });
    });
  });

  // A preset is the app's own recommendation, so applying one must not trigger
  // the warning that says a setting is outside what the scenario recommends.
  it("raises no threshold warnings for any calibrated preset", () => {
    (["balanced", "growth", "resilience"] as const).forEach((preset) => {
      builtInScenarios.forEach((scenario) => {
        const calibrated = engine.calibrateConfigForScenario(
          engine.createConfigPreset(preset, "learning"),
          scenario,
        );

        expect(
          engine.getThresholdWarnings(calibrated, scenario),
          `${scenario.id} @ ${preset}`,
        ).toEqual([]);
      });
    });
  });

  it("keeps preset difficulty ordered once calibrated", () => {
    builtInScenarios.forEach((scenario) => {
      const thresholdFor = (preset: string) =>
        engine.calibrateConfigForScenario(
          engine.createConfigPreset(preset, "learning"),
          scenario,
        ).successThreshold as number;

      expect(thresholdFor("resilience")).toBeLessThanOrEqual(
        thresholdFor("balanced"),
      );
      expect(thresholdFor("balanced")).toBeLessThanOrEqual(
        thresholdFor("growth"),
      );
    });
  });

  it("meets every goal on best play under the calibrated balanced preset", () => {
    builtInScenarios.forEach((scenario) => {
      const config = engine.calibrateConfigForScenario(
        engine.createConfigPreset("balanced", "learning"),
        scenario,
      );

      GOAL_SEEDS.forEach((seed) => {
        const report = engine.generateExecutiveReport(
          extremePlay(scenario, config, seed).best,
          scenario,
        );

        expect(
          report.goalAttainment.goals
            .filter((goal: { met: boolean }) => !goal.met)
            .map((goal: { id: string }) => goal.id),
          `${scenario.id} @ ${seed}`,
        ).toEqual([]);
      });
    });
  });

  it("spreads outcome bands across the reachable range", () => {
    builtInScenarios.forEach((scenario) => {
      const config = engine.calibrateConfigForScenario(
        engine.createConfigPreset("balanced", "learning"),
        scenario,
      );
      const best = engine.generateExecutiveReport(
        extremePlay(scenario, config).best,
        scenario,
      );
      const worst = engine.generateExecutiveReport(
        extremePlay(scenario, config).worst,
        scenario,
      );

      expect(best.outcomeBand).toBe("Transformation-ready and resilient");
      expect(worst.outcomeBand).toBe("Transformation at risk");
    });
  });

  it("moves workforce trust in every scenario", () => {
    builtInScenarios.forEach((scenario) => {
      const workforce = engine.estimateReachableWorkforceRange(scenario);

      expect(workforce.min).toBeLessThan(workforce.max);
    });
  });

  it("recommends only workforce floors the scenario can hold", () => {
    builtInScenarios.forEach((scenario) => {
      const guidance = engine.getScenarioThresholdGuidance(scenario);
      const workforce = engine.estimateReachableWorkforceRange(scenario);

      expect(guidance.workforceFloor.max).toBeLessThanOrEqual(workforce.max);
      expect(guidance.workforceFloor.min).toBeGreaterThan(workforce.min);
    });
  });

  it("fails the workforce goal on weak play and meets it on strong play", () => {
    builtInScenarios.forEach((scenario) => {
      const config = engine.calibrateConfigForScenario(
        engine.createConfigPreset("balanced", "learning"),
        scenario,
      );
      const workforceGoal = (direction: 1 | -1) =>
        engine
          .generateExecutiveReport(
            direction === 1
              ? extremePlay(scenario, config).best
              : extremePlay(scenario, config).worst,
            scenario,
          )
          .goalAttainment.goals.find(
            (goal: { id: string }) => goal.id === "workforceFloor",
          );

      expect([scenario.id, workforceGoal(1)?.met]).toEqual([scenario.id, true]);
      expect([scenario.id, workforceGoal(-1)?.met]).toEqual([scenario.id, false]);
    });
  });

  it("still honors threshold guidance authored on a scenario", () => {
    const authored = {
      successThreshold: { min: 74, max: 86 },
      riskLimit: { min: 42, max: 58 },
      workforceFloor: { min: 48, max: 62 },
      debtLimit: { min: 40, max: 56 },
    };
    const scenario = {
      ...builtInScenarios[0],
      thresholdGuidance: authored,
    } as PlayableScenario;

    expect(engine.getScenarioThresholdGuidance(scenario)).toEqual(authored);
  });
});
