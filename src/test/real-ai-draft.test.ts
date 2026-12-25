/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import { importScenarioBlueprint, type ScenarioBlueprint } from "../scenario-blueprint";
import { blankBaseScenario } from "../scenario";
import { materializeScenarioDesign } from "../scenario-designer";
import { habitPassRates } from "../scenario-rules";

/**
 * A scenario Gemini wrote from the app's own prompt on 25 December 2026, about
 * an invented parts distributor. The draft is kept as it arrived, so the checks
 * have to keep finding what was wrong with it. The repaired copy has the same
 * story, evidence and favored options.
 */
const files = import.meta.glob<string>("./fixtures/bramwell-*.json", {
  query: "?raw",
  import: "default",
  eager: true,
});
const draft = files["./fixtures/bramwell-ai-draft.json"];
const repaired = files["./fixtures/bramwell-repaired.json"];

function load(raw: string) {
  const result = importScenarioBlueprint(raw, {
    id: "bramwell",
    baseScenario: blankBaseScenario,
    timestamp: "2026-12-25T00:00:00.000Z",
  });
  if (!result.ok) throw new Error(result.errors.join(" "));
  return {
    ...result,
    scenario: materializeScenarioDesign(result.design, blankBaseScenario, result.questions),
  };
}

describe("a real AI draft", () => {
  it("imports whole, with its dates and its executives' memory", () => {
    const { questions, scenario } = load(draft);
    expect(scenario.stages).toHaveLength(5);
    expect(questions).toHaveLength(20);
    expect(questions.filter((q) => q.round.deadline === "real")).toHaveLength(6);
    expect(questions.filter((q) => q.round.deadline === "movable")).toHaveLength(6);
    expect(scenario.rounds.slice(1).every((round) => round.recall)).toBe(true);
  });

  it("is told about its seven options with no upside, and how to fix each", () => {
    const dominated = load(draft).warnings.filter((w) => /is dominated by/.test(w));
    expect(dominated).toHaveLength(7);
    for (const warning of dominated) expect(warning).toMatch(/It comes closest on \w+/);
  });

  it("is told about the option that shows what its deadline is worth", () => {
    expect(load(draft).warnings.join("\n")).toMatch(
      /"Inventory feed for a major buyer" shows \$11 million outside “The date”/,
    );
  });
});

describe("the repaired draft", () => {
  it("imports with nothing left to fix", () => {
    expect(load(repaired).warnings).toEqual([]);
  });

  it("is won by the evidence and by no shortcut", () => {
    for (const { name, passed, games } of habitPassRates(load(repaired).scenario, 50)) {
      expect(passed / games, name).toBeLessThanOrEqual(0.5);
    }
  });

  it("keeps the draft's questions, evidence and favored options", () => {
    const outline = (raw: string) =>
      (JSON.parse(raw) as ScenarioBlueprint).stages.flatMap((stage) =>
        stage.questions.map((q) => [q.title, q.briefing, q.deadline, q.evidenceFavors, q.evidence]),
      );
    expect(outline(repaired)).toEqual(outline(draft));
  });
});
