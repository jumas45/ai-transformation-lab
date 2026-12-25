import { describe, expect, it } from "vitest";
import {
  beginSimulation,
  calibrateConfigForScenario,
  createConfigPreset,
  createSimulation,
  openOptions,
} from "../engine";
import { buildScenarioBlueprintPrompt } from "../scenario-blueprint";
import { MOVABLE_DATES, STAGE_DEADLINES } from "../scenario-deadlines";
import { builtInScenarios } from "../scenario-packs";
import { habitPassRates } from "../scenario-rules";
import type { PlayableScenario } from "../scenario";

/**
 * What the published article says about the simulator, checked against the
 * simulator. If one of these fails, either the content or the article is wrong.
 */
const cases = builtInScenarios.map((s) => [s.id, s] as const);
const roundsOf = (scenario: PlayableScenario) =>
  [...scenario.rounds, ...Object.values(scenario.roundVariants).flat()];
const dateCards = builtInScenarios
  .flatMap(roundsOf)
  .flatMap((round) => round.evidence)
  .filter((item) => item.title === "The date");
const movable = Object.values(MOVABLE_DATES).flat();
const real = Object.values(STAGE_DEADLINES).flat();

describe("what the article claims about the built-in scenarios", () => {
  it("has 15 scenarios of five to seven decisions", () => {
    expect(builtInScenarios).toHaveLength(15);
    for (const { stages } of builtInScenarios) {
      expect(stages.length).toBeGreaterThanOrEqual(5);
      expect(stages.length).toBeLessThanOrEqual(7);
    }
  });

  it.each(cases)(
    "%s: no shortcut meets every goal more than half the time",
    (_id, scenario) => {
      const over = habitPassRates(scenario, 150).filter(
        ({ passed, games }) => passed / games > 0.55,
      );
      expect(over).toEqual([]);
    },
    60_000,
  );

  it("puts a price on waiting: the real dates it quotes are in the game", () => {
    expect(real.some((d) => /\$2\.4M/.test(d) && /30 days/.test(d))).toBe(true);
    expect(real.some((d) => /surge/i.test(d) && /6 weeks/.test(d))).toBe(true);
    expect(real.some((d) => /48 hours/.test(d))).toBe(true);
  });

  it("has false dates too, and they are the ones it quotes", () => {
    expect(movable.some((d) => /all-hands/i.test(d) && /6 weeks/.test(d))).toBe(true);
    expect(movable.some((d) => /extended twice/i.test(d))).toBe(true);
  });

  it("shows a false date exactly as it shows a real one until it is opened", () => {
    const face = (dates: string[]) =>
      new Set(
        dateCards
          .filter((card) => dates.includes(card.detail))
          .map((card) => `${card.title}|${card.summary}|${card.type === "financial" || card.type === "brief"}`),
      );
    expect(face(movable).size).toBeGreaterThan(0);
    expect(face(movable)).toEqual(face(real));
  });

  it("keeps who chose a date, and what it costs, inside the evidence card", () => {
    const giveaways = builtInScenarios.flatMap(roundsOf).filter((round) => {
      const date = round.evidence.find((item) => item.title === "The date");
      const shown = [
        round.title, round.decision, round.tension, round.briefing,
        ...round.evidence.map((item) => item.summary),
        ...round.options.flatMap((o) => [o.title, o.summary, o.tradeoff]),
      ].join(" ");
      return date && shown.includes(date.detail);
    });
    expect(giveaways.map((round) => round.id)).toEqual([]);
  });

  it("tells the player there is a date, in the same words for both kinds", () => {
    const dated = builtInScenarios.flatMap(roundsOf)
      .filter((round) => round.evidence.some((item) => item.title === "The date"));
    expect(dated.length).toBeGreaterThan(0);
    for (const round of dated) {
      expect(round.briefing).toMatch(/The team has also been given a date\.$/);
    }
  });

  it("can close a later option in the banking scenario after heavy spending", () => {
    const bank = builtInScenarios.find((s) => s.id === "financial-services-governance")!;
    const dearest = bank.rounds.slice(0, -1).reduce(
      (sum, r) => sum + Math.max(...r.options.map((o) => o.budgetCost)), 0);
    const left = Math.max(0, bank.startingCapital - dearest);
    const last = bank.rounds[bank.rounds.length - 1];
    expect(openOptions(last, left).length).toBeLessThan(last.options.length);
    expect(openOptions(last, left).length).toBeGreaterThan(0);
  });

  it("starts every scenario playable", () => {
    for (const scenario of builtInScenarios) {
      const config = calibrateConfigForScenario(
        createConfigPreset("balanced", "learning"), scenario);
      expect(beginSimulation(createSimulation(scenario, config)).phase).not.toBe("complete");
    }
  });
});

describe("the AI prompt carries the same lessons to new scenarios", () => {
  const prompt = buildScenarioBlueprintPrompt({ description: "A port operator." });

  it.each([
    ["no single habit wins", /no single habit/i],
    ["the habits by name", /always.*fast.*always.*groundwork.*always.*first.*always.*cheapest/is],
    ["waiting has a price", /waiting.*(cost|price)/is],
    ["a real date names who set it and what is lost", /who set.*what is lost/is],
    ["some dates can move", /could move/i],
    ["dates look the same until opened", /look the same/i],
    ["never give it away before the choice", /never.*before the (choice|player)/is],
    ["the correct option changes position", /position/i],
    ["money runs out", /run out/i],
    ["a careful player can finish", /careful player/i],
    ["executives remember", /"memory"/],
    ["no invented real events", /do not (name|invent).*real compan/is],
    ["no strawmen", /strawman|competent executive/i],
    ["a limit on how far ahead the right answer is", /10 to 20/],
    ["what each option is best at, decided first", /"bestAt"/],
    ["tradeoffs that do not grade the option", /tradeoff.*never.*(right|wrong)/is],
    ["plain words", /plain (words|language)/i],
    ["evidence decides", /"evidenceFavors"/],
  ])("%s", (_rule, pattern) => {
    expect(prompt).toMatch(pattern);
  });

  it("works out a price range from the budget it was given", () => {
    const priced = buildScenarioBlueprintPrompt({
      description: "A port operator.",
      startingCapital: 10_000_000,
      stageCount: 5,
    });
    expect(priced).toMatch(/\$2\.0M/);
  });
});
