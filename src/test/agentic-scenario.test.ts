import { describe, expect, it } from "vitest";
import { builtInScenarios } from "../scenario-packs";
import { assessScenarioQuality } from "../scenario-quality";

describe("agentic AI governance scenario", () => {
  const scenario = builtInScenarios.find((s) => s.id === "agentic-ai-governance");

  it("is built in, spans five stages and meets the content bar", () => {
    expect(scenario?.title).toBe("Agents in Production");
    expect(scenario?.stages).toHaveLength(5);
    expect(assessScenarioQuality(scenario!)).toEqual(
      assessScenarioQuality(builtInScenarios[0]),
    );
  });

  it("asks about agents at every stage, including drawn variants", () => {
    for (const [index, stage] of scenario!.stages.entries()) {
      for (const round of [scenario!.rounds[index], ...scenario!.roundVariants[stage.id]]) {
        expect(JSON.stringify(round)).toMatch(/agent/i);
      }
    }
  });
});

describe("agentic AI governance option wording", () => {
  const titlesOf = (s: (typeof builtInScenarios)[number]) =>
    [...s.rounds, ...Object.values(s.roundVariants).flat()].flatMap((round) =>
      round.options.map((option) => option.title),
    );

  it("writes its own options instead of reusing the shared template", () => {
    const shared = new Set(
      builtInScenarios
        .filter((s) => s.id !== "agentic-ai-governance")
        .flatMap(titlesOf),
    );
    const own = titlesOf(
      builtInScenarios.find((s) => s.id === "agentic-ai-governance")!,
    );

    expect(own.filter((title) => shared.has(title))).toEqual([]);
  });
});
