import { describe, expect, it } from "vitest";
import {
  DEFAULT_SCORING_WEIGHTS,
  createConfigPreset,
  createSimulation,
} from "../engine";
import {
  builtInScenarios,
  coreScenarios,
  industryScenarios,
  resolveBaseScenario,
} from "../scenario-packs";
import { BLANK_BASE_SCENARIO_ID, blankBaseScenario } from "../scenario";

const expectedCoreIds = [
  "shadow-ai-crisis",
  "cost-cutting-mandate",
  "innovation-first",
  "legacy-transformation",
  "agentic-ai-governance",
];

const expectedIndustryIds = [
  "silicon-horizon",
  "professional-services-billable-hour",
  "saas-ai-scale",
  "financial-services-governance",
  "healthcare-clinical-adoption",
  "manufacturing-intelligent-operations",
  "government-responsible-services",
  "retail-margin-growth",
  "energy-resilient-operations",
  "startup-ai-native-growth",
];

describe("built-in scenario packs", () => {
  it("registers every promised reusable core scenario", () => {
    expect(coreScenarios.map((scenario) => scenario.id)).toEqual(
      expectedCoreIds,
    );
  });

  it("registers every promised industry scenario", () => {
    expect(industryScenarios.map((scenario) => scenario.id)).toEqual(
      expectedIndustryIds,
    );
  });

  it("uses unique scenario identities and preserves the registry order", () => {
    expect(builtInScenarios).toEqual([
      ...industryScenarios,
      ...coreScenarios,
    ]);
    expect(
      new Set(builtInScenarios.map((scenario) => scenario.id)).size,
    ).toBe(builtInScenarios.length);
  });

  it("makes every scenario a complete sequential randomized experience", () => {
    for (const scenario of builtInScenarios) {
      expect(scenario.stages.length).toBeGreaterThanOrEqual(2);
      expect(scenario.stages.length).toBeLessThanOrEqual(12);
      expect(scenario.rounds).toHaveLength(scenario.stages.length);
      expect(scenario.maxTurns).toBe(scenario.stages.length);

      scenario.stages.forEach((stage, index) => {
        const pool = [
          scenario.rounds[index],
          ...(scenario.roundVariants[stage.id] ?? []),
        ];
        expect(stage.title.trim()).not.toBe("");
        expect(pool).toHaveLength(6);
        expect(new Set(pool.map((question) => question.id)).size).toBe(6);
        expect(
          new Set(
            pool.map((question) =>
              `${question.title}|${question.decision}`.toLowerCase(),
            ),
          ).size,
        ).toBe(6);
        pool.forEach((question) => {
          expect(question.sequence).toBe(index + 1);
          expect(question.evidence.length).toBeGreaterThan(0);
          expect(question.options.length).toBeGreaterThanOrEqual(2);
        });
      });
    }
  });

  it("starts every scenario from its own organizational posture", () => {
    const postures = builtInScenarios.map((scenario) =>
      JSON.stringify(scenario.startingMetrics),
    );

    expect(new Set(postures).size).toBe(builtInScenarios.length);
  });

  it("judges every scenario by its own scorecard", () => {
    // Stated, not inherited: a scenario with no weights falls back to the flat
    // platform default, which is the thing every other pack stopped doing.
    builtInScenarios.forEach((scenario) => {
      expect([scenario.id, scenario.scoringWeights]).not.toEqual([
        scenario.id,
        undefined,
      ]);
    });

    const scorecards = builtInScenarios.map((scenario) =>
      JSON.stringify(scenario.scoringWeights),
    );

    expect(new Set(scorecards).size).toBe(builtInScenarios.length);
    expect(scorecards).not.toContain(JSON.stringify(DEFAULT_SCORING_WEIGHTS));
  });

  it("creates a deterministic session for every built-in scenario", () => {
    const config = createConfigPreset("balanced", "learning");

    for (const scenario of builtInScenarios) {
      const first = createSimulation(scenario, config, {
        seed: `test-${scenario.id}`,
      });
      const second = createSimulation(scenario, config, {
        seed: `test-${scenario.id}`,
      });

      expect(first.maxRounds).toBe(scenario.stages.length);
      expect(first.selectedRoundIds).toEqual(second.selectedRoundIds);
    }
  });

  it("resolves a base scenario by id, including the unlisted blank canvas", () => {
    expect(resolveBaseScenario("silicon-horizon")?.id).toBe("silicon-horizon");
    expect(resolveBaseScenario(BLANK_BASE_SCENARIO_ID)).toBe(blankBaseScenario);
    expect(resolveBaseScenario("not-a-scenario")).toBeUndefined();
  });

  it("keeps the blank canvas out of the playable registry", () => {
    expect(
      builtInScenarios.some(
        (scenario) => scenario.id === BLANK_BASE_SCENARIO_ID,
      ),
    ).toBe(false);
  });
});
