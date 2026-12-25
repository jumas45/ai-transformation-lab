import { describe, expect, it } from "vitest";
import * as engineModule from "../engine";
import { siliconHorizonScenario as publishedScenario } from "../scenario";

/** Room for any path, so these tests cover mechanics and not the budget. */
const siliconHorizonScenario = {
  ...publishedScenario,
  startingCapital: 45_000_000,
};

type EngineApi = {
  createConfigPreset: (
    preset: string,
    mode: "learning" | "assessment",
  ) => Record<string, unknown>;
  validateSimulationConfig: (config: Record<string, unknown>) => string[];
  getScenarioThresholdGuidance: (
    scenario: typeof siliconHorizonScenario,
  ) => Record<string, { min: number; max: number }>;
  getThresholdWarnings: (
    config: Record<string, unknown>,
    scenario: typeof siliconHorizonScenario,
  ) => string[];
  calculateOverallScore: (
    metrics: typeof siliconHorizonScenario.startingMetrics,
    weights?: Record<string, number>,
  ) => number;
  createSimulation: (
    scenario: typeof siliconHorizonScenario,
    config: Record<string, unknown>,
    options?: { seed?: string; selectedRoundIds?: string[] },
  ) => any;
  beginSimulation: (state: any) => any;
  submitDecision: (
    state: any,
    scenario: typeof siliconHorizonScenario,
    submission: { optionId: string; rationale: string },
  ) => any;
  continueSimulation: (
    state: any,
    scenario: typeof siliconHorizonScenario,
  ) => any;
  generateExecutiveReport: (
    state: any,
    scenario: typeof siliconHorizonScenario,
  ) => any;
  buildCounterfactual: (
    scenario: typeof siliconHorizonScenario,
    config: Record<string, unknown>,
    decisions: any[],
    decisionIndex: number,
    replacementOptionId: string,
  ) => any;
  resolveScenarioRound: (
    scenario: typeof siliconHorizonScenario,
    state: any,
    roundIndex: number,
  ) => { id: string };
};

const engine = engineModule as unknown as EngineApi;

function createLearningState() {
  const config = engine.createConfigPreset("balanced", "learning");
  return engine.beginSimulation(
    engine.createSimulation(siliconHorizonScenario, config, {
      seed: "canonical-engine-tests",
      selectedRoundIds: siliconHorizonScenario.rounds.map((round) => round.id),
    }),
  );
}

function playDecision(state: any, optionId: string) {
  return engine.submitDecision(state, siliconHorizonScenario, {
    optionId,
    rationale: "This choice balances measurable value with durable capability.",
  });
}

describe("MVP simulation engine", () => {
  it("exposes the deterministic simulation API", () => {
    expect(engine.createSimulation).toBeTypeOf("function");
    expect(engine.submitDecision).toBeTypeOf("function");
  });

  it("creates an immutable configuration snapshot for a five-round session", () => {
    const config = engine.createConfigPreset("balanced", "learning");
    const state = engine.createSimulation(siliconHorizonScenario, config);

    expect(state.phase).toBe("briefing");
    expect(state.currentRoundIndex).toBe(0);
    expect(state.maxRounds).toBe(5);
    expect(state.resources.budgetRemaining).toBe(45_000_000);
    expect(state.configSnapshot).toEqual(config);
    expect(state.configSnapshot).not.toBe(config);
    expect(state.scenarioSnapshot).toEqual(siliconHorizonScenario);
    expect(state.scenarioSnapshot).not.toBe(siliconHorizonScenario);
  });

  it("selects the same question variants whenever a run seed is reused", () => {
    const config = engine.createConfigPreset("balanced", "learning");
    const first = engine.createSimulation(siliconHorizonScenario, config, {
      seed: "repeatable-leadership-cohort",
    });
    const second = engine.createSimulation(siliconHorizonScenario, config, {
      seed: "repeatable-leadership-cohort",
    });

    expect(first.seed).toBe("repeatable-leadership-cohort");
    expect(first.selectedRoundIds).toEqual(second.selectedRoundIds);
    expect(first.selectedRoundIds).toHaveLength(5);
  });

  it("selects a different question mix for a different run seed", () => {
    const config = engine.createConfigPreset("balanced", "learning");
    const first = engine.createSimulation(siliconHorizonScenario, config, {
      seed: "seed-0",
    });
    const second = engine.createSimulation(siliconHorizonScenario, config, {
      seed: "seed-1",
    });

    expect(first.selectedRoundIds).not.toEqual(second.selectedRoundIds);
  });

  it("resolves the selected question variant stored in session state", () => {
    const config = engine.createConfigPreset("balanced", "learning");
    const state = engine.createSimulation(siliconHorizonScenario, config, {
      seed: "stored-question-mix",
    });

    expect(
      engine.resolveScenarioRound(siliconHorizonScenario, state, 0).id,
    ).toBe(state.selectedRoundIds[0]);
  });

  it("rejects threshold values outside the absolute metric scale", () => {
    const config = {
      ...engine.createConfigPreset("balanced", "learning"),
      successThreshold: 101,
    };

    expect(engine.validateSimulationConfig(config)).toContain(
      "Success threshold must be between 0 and 100.",
    );
  });

  it("derives recommended threshold ranges from the selected scenario", () => {
    const baseline = engine.getScenarioThresholdGuidance(
      siliconHorizonScenario,
    );
    const highRiskScenario = {
      ...siliconHorizonScenario,
      startingMetrics: {
        ...siliconHorizonScenario.startingMetrics,
        riskExposure: 75,
        workforceTrust: 25,
        transformationDebt: 65,
      },
    };

    expect(
      engine.getScenarioThresholdGuidance(highRiskScenario),
    ).not.toEqual(baseline);
  });

  it("uses threshold guidance authored directly on a custom scenario", () => {
    const thresholdGuidance = {
      successThreshold: { min: 74, max: 86 },
      riskLimit: { min: 42, max: 58 },
      workforceFloor: { min: 48, max: 62 },
      debtLimit: { min: 40, max: 56 },
    };
    const scenario = { ...siliconHorizonScenario, thresholdGuidance };

    expect(engine.getScenarioThresholdGuidance(scenario)).toEqual(
      thresholdGuidance,
    );
  });

  it("uses scenario scoring weights when calculating the overall score", () => {
    const metrics = {
      valueOutlook: 80,
      deliveryMomentum: 80,
      workforceTrust: 80,
      riskExposure: 80,
      governanceMaturity: 80,
      technicalResilience: 80,
      leadershipAlignment: 80,
      transformationDebt: 80,
    };

    expect(engine.calculateOverallScore(metrics)).toBe(65);
    expect(
      engine.calculateOverallScore(metrics, {
        positiveOutcomes: 50,
        riskAndDebt: 50,
      }),
    ).toBe(50);
  });

  it("weights each of the eight metrics individually", () => {
    const metrics = {
      valueOutlook: 80,
      deliveryMomentum: 80,
      workforceTrust: 80,
      riskExposure: 80,
      governanceMaturity: 80,
      technicalResilience: 80,
      leadershipAlignment: 80,
      transformationDebt: 80,
    };
    const zero = {
      valueOutlook: 0,
      deliveryMomentum: 0,
      workforceTrust: 0,
      governanceMaturity: 0,
      technicalResilience: 0,
      leadershipAlignment: 0,
      riskExposure: 0,
      transformationDebt: 0,
    };
    const equal = {
      valueOutlook: 12.5,
      deliveryMomentum: 12.5,
      workforceTrust: 12.5,
      governanceMaturity: 12.5,
      technicalResilience: 12.5,
      leadershipAlignment: 12.5,
      riskExposure: 12.5,
      transformationDebt: 12.5,
    };

    // Equal per-metric weights reproduce the default grouped result.
    expect(engine.calculateOverallScore(metrics, equal)).toBe(65);
    // All weight on a positive metric returns that metric's value.
    expect(
      engine.calculateOverallScore(metrics, { ...zero, valueOutlook: 100 }),
    ).toBe(80);
    // All weight on an inverted metric returns 100 minus its value.
    expect(
      engine.calculateOverallScore(metrics, { ...zero, riskExposure: 100 }),
    ).toBe(20);
  });

  it("warns about targets outside scenario recommendations without blocking them", () => {
    const config = {
      ...engine.createConfigPreset("balanced", "learning"),
      successThreshold: 99,
    };

    expect(engine.validateSimulationConfig(config)).toEqual([]);
    expect(
      engine.getThresholdWarnings(config, siliconHorizonScenario),
    ).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/success threshold.*recommended/i),
      ]),
    );
  });

  it("records a submitted decision, rationale, contribution ledger, and budget cost", () => {
    const initial = createLearningState();
    const next = playDecision(initial, "focused-fab-pilot");

    expect(next.phase).toBe("consequence");
    expect(next.decisions).toHaveLength(1);
    expect(next.decisions[0].rationale).toMatch(/measurable value/i);
    expect(next.resources.budgetRemaining).toBe(38_000_000);
    expect(next.metrics.valueOutlook).toBe(56);
    expect(next.contributionLedger).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sourceId: "focused-fab-pilot",
          metric: "valueOutlook",
          delta: 8,
        }),
      ]),
    );
  });

  it("applies a delayed effect when its scheduled round begins", () => {
    let state = createLearningState();

    state = playDecision(state, "enterprise-ai-office");
    state = engine.continueSimulation(state, siliconHorizonScenario);
    state = playDecision(state, "fund-data-foundation");
    state = engine.continueSimulation(state, siliconHorizonScenario);
    state = playDecision(state, "transparent-root-cause");
    state = engine.continueSimulation(state, siliconHorizonScenario);

    expect(state.currentRoundIndex).toBe(3);
    expect(state.contributionLedger).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sourceType: "delayed",
          sourceId: "fund-data-foundation",
          metric: "valueOutlook",
          delta: 9,
        }),
      ]),
    );
  });

  it("completes after five decisions and produces an evidence-linked executive report", () => {
    let state = createLearningState();
    const options = [
      "focused-fab-pilot",
      "fund-data-foundation",
      "transparent-root-cause",
      "role-redesign",
      "balanced-scale-plan",
    ];

    for (const optionId of options) {
      state = playDecision(state, optionId);
      if (state.phase !== "complete") {
        state = engine.continueSimulation(state, siliconHorizonScenario);
      }
    }

    const report = engine.generateExecutiveReport(
      state,
      siliconHorizonScenario,
    );

    expect(state.phase).toBe("complete");
    expect(state.snapshots).toHaveLength(6);
    expect(report.overallScore).toBeGreaterThanOrEqual(0);
    expect(report.overallScore).toBeLessThanOrEqual(100);
    expect(report.criticalMoments[0].evidence.optionTitle).toBe(
      "Focus on two fab value streams",
    );
    expect(report.goalAttainment.goals).toHaveLength(4);
    expect(report.goalAttainment.metCount).toBe(
      report.goalAttainment.goals.filter((goal: { met: boolean }) => goal.met)
        .length,
    );
  });

  it("replays an alternate choice without changing the original decision history", () => {
    let state = createLearningState();
    const options = [
      "focused-fab-pilot",
      "scale-predictive-maintenance",
      "transparent-root-cause",
      "role-redesign",
      "balanced-scale-plan",
    ];

    for (const optionId of options) {
      state = playDecision(state, optionId);
      if (state.phase !== "complete") {
        state = engine.continueSimulation(state, siliconHorizonScenario);
      }
    }

    const originalDecisions = structuredClone(state.decisions);
    const first = engine.buildCounterfactual(
      siliconHorizonScenario,
      state.configSnapshot,
      state.decisions,
      0,
      "enterprise-ai-office",
    );
    const second = engine.buildCounterfactual(
      siliconHorizonScenario,
      state.configSnapshot,
      state.decisions,
      0,
      "enterprise-ai-office",
    );

    expect(state.decisions).toEqual(originalDecisions);
    expect(first).toEqual(second);
    expect(first.changedDecision.originalOptionId).toBe("focused-fab-pilot");
    expect(first.changedDecision.replacementOptionId).toBe(
      "enterprise-ai-office",
    );
    expect(first.metricDeltas).toBeTruthy();
  });
});
