import { describe, expect, it } from "vitest";
import { builtInScenarios } from "../scenario-packs";
import type { PlayableScenario, ScenarioRound } from "../scenario";

const HAND_AUTHORED = ["silicon-horizon", "professional-services-billable-hour"];

const generatedRounds = (scenario: PlayableScenario): ScenarioRound[] => {
  const all = [...scenario.rounds, ...Object.values(scenario.roundVariants).flat()];
  return HAND_AUTHORED.includes(scenario.id)
    ? all.filter((round) => /-(evidence|external-shift|capacity|accountability)$/.test(round.id))
    : all;
};

const cases = builtInScenarios.map((s) => [s.id, s] as const);

describe("generated content is specific to its scenario", () => {
  it.each(cases)("%s backs every question with a figure", (_id, scenario) => {
    const vague = generatedRounds(scenario).filter(
      (round) => !round.evidence.some((e) => /\d/.test(`${e.summary} ${e.detail}`)),
    );
    expect(vague.map((round) => round.id)).toEqual([]);
  });

  it("does not share evidence text between scenarios", () => {
    const owners = new Map<string, Set<string>>();
    for (const scenario of builtInScenarios) {
      for (const round of generatedRounds(scenario)) {
        for (const e of round.evidence) {
          owners.set(e.detail, (owners.get(e.detail) ?? new Set()).add(scenario.id));
        }
      }
    }
    expect([...owners].filter(([, ids]) => ids.size > 1)).toEqual([]);
  });

  it.each(cases)("%s does not splice clauses into broken sentences", (_id, scenario) => {
    const text = JSON.stringify(generatedRounds(scenario));
    expect(text).not.toMatch(/immediate objective is to/i);
    expect(text).not.toMatch(/(because|since|given that|while|even though|accepting that|despite the fact that) [A-Z]/);
    expect(text).not.toMatch(/decide how to decide|work to (choose|set|define|prioritize)/i);
  });
});

describe("pressures are events, not standing constraints", () => {
  it.each(cases)("%s never reports a constraint as news", (_id, scenario) => {
    const summaries = generatedRounds(scenario).flatMap((round) =>
      round.evidence.map((e) => e.summary),
    );
    for (const constraint of scenario.constraints) {
      expect(summaries).not.toContain(`What changed: ${constraint}.`);
    }
  });
});
