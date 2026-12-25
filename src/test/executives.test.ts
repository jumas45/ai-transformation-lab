import { describe, expect, it } from "vitest";
import { METRIC_LABELS } from "../engine";
import * as engine from "../engine";
import { EXECUTIVES, reactionsTo, supportFrom, titleIn } from "../executives";
import { builtInScenarios } from "../scenario-packs";
import type { MetricKey } from "../scenario";

const start = builtInScenarios[0].startingMetrics;

describe("executives", () => {
  it("give each of the eight scores exactly one owner", () => {
    const owned = EXECUTIVES.flatMap((e) => e.cares);
    expect(owned).toHaveLength(8);
    expect(new Set(owned)).toEqual(new Set(Object.keys(METRIC_LABELS)));
  });

  it("draw support only from the scores they care about", () => {
    for (const executive of EXECUTIVES) {
      const before = supportFrom(executive, start);
      for (const key of Object.keys(start) as MetricKey[]) {
        const inverse = key === "riskExposure" || key === "transformationDebt";
        const better = { ...start, [key]: start[key] + (inverse ? -20 : 20) };
        const after = supportFrom(executive, better);
        if (executive.cares.includes(key)) expect(after).toBeGreaterThan(before);
        else expect(after).toBe(before);
      }
    }
  });

  it("have a title that fits the organization", () => {
    const firm = "professional-services-billable-hour";
    expect(titleIn(EXECUTIVES[0], firm)).toBe("Managing Partner");
    expect(titleIn(EXECUTIVES[0], "saas-ai-scale")).toBe("CEO");
  });

  it("react in their own words, for and against, and never as the option's trade-off", () => {
    const heard = new Set<string>();
    for (const scenario of builtInScenarios) {
      const config = engine.calibrateConfigForScenario(
        engine.createConfigPreset("balanced", "learning"),
        scenario,
      );
      for (const tag of ["speed", "foundation"]) {
        let state = engine.beginSimulation(engine.createSimulation(scenario, config, { seed: tag }));
        while (state.phase !== "complete") {
          const options = engine.openOptions(
            engine.resolveScenarioRound(scenario, state, state.currentRoundIndex),
            state.resources.budgetRemaining,
          );
          const option = options.find((o) => o.tags.includes(tag)) ?? options[0];
          state = engine.submitDecision(state, scenario, {
            optionId: option.id,
            rationale: "Executive reaction rationale.",
          });
          const decision = state.decisions.at(-1)!;
          const reactions = reactionsTo(decision);
          expect(reactions.length).toBeGreaterThan(0);
          expect(reactions.length).toBeLessThanOrEqual(2);
          expect(new Set(reactions.map((r) => r.executive.id)).size).toBe(reactions.length);
          for (const reaction of reactions) {
            expect(reaction.line).not.toBe(option.tradeoff);
            heard.add(reaction.line);
          }
          if (state.phase === "consequence") state = engine.continueSimulation(state, scenario);
        }
      }
    }
    expect(heard.size).toBeGreaterThan(25);
  });
});
