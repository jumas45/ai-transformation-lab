import { describe, expect, it } from "vitest";
import { DEFAULT_SCORING_WEIGHTS } from "../engine";
import {
  BLANK_BASE_SCENARIO_ID,
  blankBaseScenario,
  siliconHorizonScenario,
} from "../scenario";

describe("Silicon Horizon scenario", () => {
  it("contains the five required executive decision rounds", () => {
    const scenario = siliconHorizonScenario as typeof siliconHorizonScenario & {
      rounds?: unknown[];
    };

    expect(scenario.rounds).toHaveLength(5);
  });

  it("gives every round evidence and at least three viable choices", () => {
    const scenario = siliconHorizonScenario as typeof siliconHorizonScenario & {
      rounds?: Array<{ evidence: unknown[]; options: unknown[] }>;
    };

    for (const baseRound of scenario.rounds ?? []) {
      const pool = [
        baseRound,
        ...(scenario.roundVariants?.[baseRound.id] ?? []),
      ];
      for (const round of pool) {
        expect(round.evidence.length).toBeGreaterThan(0);
        expect(round.options.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("provides at least two question variants for every decision stage", () => {
    const scenario = siliconHorizonScenario as typeof siliconHorizonScenario & {
      roundVariants?: Record<string, unknown[]>;
    };

    for (const round of scenario.rounds) {
      expect([
        round,
        ...(scenario.roundVariants?.[round.id] ?? []),
      ]).toHaveLength(2);
    }
  });
});

describe("blank base scenario", () => {
  it("carries no authored narrative content to inherit", () => {
    expect(blankBaseScenario.id).toBe(BLANK_BASE_SCENARIO_ID);
    expect(blankBaseScenario.industry).toBe("");
    expect(blankBaseScenario.summary).toBe("");
    expect(blankBaseScenario.mandate).toBe("");
    expect(blankBaseScenario.constraints).toEqual([]);
    expect(blankBaseScenario.stages).toEqual([]);
    expect(blankBaseScenario.rounds).toEqual([]);
    expect(blankBaseScenario.roundVariants).toEqual({});
  });

  it("starts every metric at the neutral midpoint", () => {
    expect(Object.values(blankBaseScenario.startingMetrics)).toEqual(
      new Array(8).fill(50),
    );
  });

  it("uses the platform default scoring weights and derives no guidance", () => {
    expect(blankBaseScenario.scoringWeights).toEqual(DEFAULT_SCORING_WEIGHTS);
    expect(blankBaseScenario.thresholdGuidance).toBeUndefined();
  });
});
