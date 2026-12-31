import { describe, expect, it } from "vitest";
import * as engine from "../engine";
import type { DecisionOption } from "../scenario";
import { builtInScenarios } from "../scenario-packs";

/**
 * Option count, total cost and an order-sensitive digest, recorded before
 * budgets were lowered. Prices must not move when a budget does (ADR-0043).
 */
const PRICES: Record<string, [number, number, number]> = {
  "silicon-horizon": [90, 203230000, 715672927],
  "professional-services-billable-hour": [108, 75133600, 135955814],
  "saas-ai-scale": [108, 70783200, 278554061],
  "financial-services-governance": [90, 147465000, 243491542],
  "healthcare-clinical-adoption": [90, 78648000, 277118952],
  "manufacturing-intelligent-operations": [90, 93394500, 698484510],
  "government-responsible-services": [108, 82580400, 444810164],
  "retail-margin-growth": [90, 63901500, 855753401],
  "energy-resilient-operations": [90, 127803000, 681670805],
  "startup-ai-native-growth": [90, 19750500, 530876160],
  "shadow-ai-crisis": [90, 44239500, 293932657],
  "cost-cutting-mandate": [90, 49155000, 434387843],
  "innovation-first": [90, 73732500, 136663766],
  "legacy-transformation": [126, 258063750, 765301480],
  "agentic-ai-governance": [90, 89200000, 919860175],
};

const SEEDS = Array.from({ length: 150 }, (_, index) => `budget-${index}`);
const config = engine.createConfigPreset("balanced", "learning");
const cases = builtInScenarios.map((scenario) => [scenario.id, scenario] as const);

/** The share of runs in which this player found an option they could not afford. */
function shareShort(
  scenario: (typeof builtInScenarios)[number],
  pick: (options: DecisionOption[]) => DecisionOption,
) {
  const short = SEEDS.filter((seed) => {
    let state = engine.beginSimulation(engine.createSimulation(scenario, config, { seed }));
    let met = false;
    while (state.phase !== "complete") {
      const round = engine.resolveScenarioRound(scenario, state, state.currentRoundIndex);
      const open = engine.openOptions(round, state.resources.budgetRemaining);
      expect(open.length).toBeGreaterThan(0);
      met ||= !open.includes(pick(round.options));
      state = engine.submitDecision(state, scenario, { optionId: pick(open).id, rationale: "Budget probe rationale." });
      expect(state.resources.budgetRemaining).toBeGreaterThanOrEqual(0);
      if (state.phase === "consequence") state = engine.continueSimulation(state, scenario);
    }
    return met;
  });
  return short.length / SEEDS.length;
}
const byCost = (options: DecisionOption[]) => [...options].sort((a, b) => a.budgetCost - b.budgetCost);

describe("budgets", () => {
  it.each(cases)("%s keeps every option at its price", (id, scenario) => {
    const costs = scenario.stages
      .flatMap((stage, i) => [scenario.rounds[i], ...(scenario.roundVariants[stage.id] ?? [])])
      // The trial's added choice has its own price check (ask-to-move.test.ts).
      .flatMap((round) => round.options.filter((option) => !option.tags.includes("ask")))
      .map((option) => option.budgetCost);
    const digest = costs.reduce((hash, cost) => (hash * 31 + cost) % 1_000_000_007, 7);
    expect([costs.length, costs.reduce((a, b) => a + b, 0), digest]).toEqual(PRICES[id]);
  });

  // Hand-written questions vary more in price, so a run can miss the dear ones.
  // The last two keep the budgets they were written with.
  const FLOORS: Record<string, number> = {
    "silicon-horizon": 0.25,
    "agentic-ai-governance": 0.05,
    "professional-services-billable-hour": 0.05,
  };
  it.each(cases)("%s runs short for a player who always buys the most expensive", (id, scenario) => {
    expect(shareShort(scenario, (options) => byCost(options).at(-1)!)).toBeGreaterThanOrEqual(FLOORS[id] ?? 0.4);
  });

  it.each(cases)("%s leaves a careful spender free to choose", (_id, scenario) => {
    expect(shareShort(scenario, (options) => byCost(options)[0])).toBeLessThanOrEqual(0.1);
  });

  const round = (...costs: number[]) =>
    ({ options: costs.map((budgetCost, i) => ({ id: `o${i}`, budgetCost })) }) as unknown as Parameters<typeof engine.openOptions>[0];

  it("always leaves the least expensive option open", () => {
    expect(engine.openOptions(round(5, 3, 9), 5).map((o) => o.id)).toEqual(["o0", "o1"]);
    expect(engine.openOptions(round(5, 3, 9), 1).map((o) => o.id)).toEqual(["o1"]);
  });

  it("names the stage a replayed choice would have made unaffordable", () => {
    const scenario = {
      ...builtInScenarios.find((s) => s.id === "retail-margin-growth")!,
      startingCapital: 1_000_000_000,
    };
    let state = engine.beginSimulation(engine.createSimulation(scenario, config, { seed: "replay" }));
    while (state.phase !== "complete") {
      const current = engine.resolveScenarioRound(scenario, state, state.currentRoundIndex);
      state = engine.submitDecision(state, scenario, { optionId: byCost(current.options).at(state.currentRoundIndex === 0 ? 0 : -1)!.id, rationale: "Budget probe rationale." });
      if (state.phase === "consequence") state = engine.continueSimulation(state, scenario);
    }
    const dearest = byCost(engine.resolveScenarioRound(scenario, state, 0).options).at(-1)!;
    expect(engine.stageShortOfBudget(scenario, state, 0, dearest.id)).toBeNull();
    const spent = scenario.startingCapital - state.resources.budgetRemaining;
    const tight = { ...scenario, startingCapital: spent };
    const stage = engine.stageShortOfBudget(tight, state, 0, dearest.id);
    expect(stage).toBeGreaterThan(1);
    expect(() => engine.buildCounterfactual(tight, config, state.decisions, 0, dearest.id)).toThrow(/budget/i);
  });
});
