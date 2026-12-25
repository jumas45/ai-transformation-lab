import { describe, expect, it } from "vitest";
import { DEFAULT_SCORING_WEIGHTS } from "../engine";
import type { MetricEffect, MetricKey } from "../scenario";
import { builtInScenarios } from "../scenario-packs";

const scenario = builtInScenarios.find((s) => s.id === "agentic-ai-governance")!;
const pools = scenario.stages.map((stage, i) => [
  scenario.rounds[i],
  ...scenario.roundVariants[stage.id],
]);
const options = pools.flat().flatMap((round) => round.options);
const unique = (values: string[]) => new Set(values).size;

describe("Agents in Production is written case by case", () => {
  it("keeps six distinct dilemmas at every stage", () => {
    for (const pool of pools) {
      expect(pool).toHaveLength(6);
      expect(unique(pool.map((r) => r.decision))).toBe(6);
      expect(unique(pool.map((r) => r.briefing))).toBe(6);
    }
  });

  it("repeats no option text, coaching or delayed consequence", () => {
    expect(options).toHaveLength(90);
    expect(unique(options.map((o) => o.title))).toBe(90);
    expect(unique(options.map((o) => o.summary))).toBe(90);
    expect(unique(options.map((o) => o.coaching))).toBe(90);
    expect(unique(options.map((o) => o.delayedEffects![0].label))).toBe(90);
  });

  const harmful = (e: MetricEffect) =>
    e.metric === "riskExposure" || e.metric === "transformationDebt"
      ? e.delta > 0
      : e.delta < 0;
  const weights = (scenario.scoringWeights ?? DEFAULT_SCORING_WEIGHTS) as Record<MetricKey, number>;
  const worth = (o: (typeof options)[number]) =>
    [...o.effects, ...o.delayedEffects!.flatMap((d) => d.effects)].reduce(
      (total, e) => total + (harmful(e) ? -1 : 1) * Math.abs(e.delta) * weights[e.metric],
      0,
    );
  const best = (list: typeof options) =>
    list.reduce((a, b) => (worth(b) > worth(a) ? b : a));

  it("sometimes rewards the cheap move, at every stage", () => {
    for (const pool of pools) {
      const cheapWins = pool.filter(
        (r) => best(r.options).budgetCost === Math.min(...r.options.map((o) => o.budgetCost)),
      );
      expect(cheapWins.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("lets a good choice carry a later cost in at least a third of questions", () => {
    const backfiring = pools
      .flat()
      .filter((r) => best(r.options).delayedEffects!.some((d) => d.effects.some(harmful)));
    expect(backfiring.length).toBeGreaterThanOrEqual(10);
  });

  it("makes money bind without ever leaving a player stuck", () => {
    const capital = scenario.startingCapital;
    const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);
    const dearest = pools.map((p) => Math.max(...p.flatMap((r) => r.options.map((o) => o.budgetCost))));
    expect(sum(dearest)).toBeGreaterThan(capital);

    // Every amount a player could have spent must still afford the next stage.
    let spent = new Set([0]);
    for (const pool of pools) {
      for (const already of spent) {
        for (const round of pool) {
          expect(capital - already).toBeGreaterThanOrEqual(
            Math.min(...round.options.map((o) => o.budgetCost)),
          );
        }
      }
      spent = new Set(
        [...spent].flatMap((already) =>
          pool.flatMap((r) => r.options.map((o) => already + o.budgetCost)).filter((v) => v <= capital),
        ),
      );
    }
  });
});
