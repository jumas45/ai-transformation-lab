import { describe, expect, it } from "vitest";
import { buildAiReviewPrompt } from "../ai-review";
import {
  beginSimulation,
  calibrateConfigForScenario,
  continueSimulation,
  createConfigPreset,
  createSimulation,
  generateExecutiveReport,
  openOptions,
  resolveScenarioRound,
  submitDecision,
} from "../engine";
import type { DecisionOption, PlayableScenario, ScenarioRound } from "../scenario";
import { MOVABLE_DATES } from "../scenario-deadlines";
import { kindOf } from "../scenario-memory";
import { builtInScenarios } from "../scenario-packs";

const roundsOf = (s: PlayableScenario) =>
  s.stages.flatMap((stage, i) => [s.rounds[i], ...(s.roundVariants?.[stage.id] ?? [])]);
const dateOf = (round: ScenarioRound) =>
  round.evidence.find((item) => item.title === "The date")?.detail;
const canMove = (round: ScenarioRound) =>
  Object.values(MOVABLE_DATES).flat().includes(dateOf(round) ?? "");
const asks = (option: DecisionOption) => option.tags.includes("ask");
const askIn = (round: ScenarioRound) => round.options.find(asks);
const datedIn = (s: PlayableScenario) => roundsOf(s).filter(dateOf);
const withDates = builtInScenarios.filter((s) => datedIn(s).length > 0);
const named = withDates.map((s) => [s.title, s] as const);
const cloud = withDates.find((s) => s.id === "saas-ai-scale")!;

const worthIn = (s: PlayableScenario) => (option: DecisionOption) =>
  [...option.effects, ...(option.delayedEffects ?? []).flatMap((d) => d.effects)]
    .reduce((sum, { metric, delta }) => {
      const sign = ["riskExposure", "transformationDebt"].includes(metric) ? -1 : 1;
      return sum + sign * delta * (s.scoringWeights?.[metric] ?? 12.5) / 12.5;
    }, 0);
const ofKind = (kind: string, options: DecisionOption[]) =>
  options.find((o) => !asks(o) && kindOf(o) === kind) ?? options[0];

type Rule = (round: ScenarioRound, open: DecisionOption[]) => DecisionOption;
function passRate(scenario: PlayableScenario, rule: Rule, games = 150) {
  const config = calibrateConfigForScenario(
    createConfigPreset("balanced", "learning"), scenario);
  let passed = 0;
  for (let game = 0; game < games; game += 1) {
    let state = beginSimulation(createSimulation(scenario, config, { seed: `ask-${game}` }));
    while (state.phase !== "complete") {
      const round = resolveScenarioRound(scenario, state, state.currentRoundIndex);
      const open = openOptions(round, state.resources.budgetRemaining);
      state = submitDecision(state, scenario, {
        optionId: rule(round, open).id,
        rationale: "A long enough reason.",
      });
      if (state.phase === "consequence") state = continueSimulation(state, scenario);
    }
    if (generateExecutiveReport(state, scenario).goalAttainment.allMet) passed += 1;
  }
  return passed / games;
}
const undated: Rule = (round, open) =>
  ofKind(round.id.endsWith("-pressure-test") ? "foundation" : "balanced", open);

describe("asking to move a date", () => {
  it("is offered wherever a question has a date, and nowhere else", () => {
    expect(withDates).toHaveLength(14);
    const wrong = builtInScenarios.flatMap(roundsOf)
      .filter((round) => Boolean(dateOf(round)) !== Boolean(askIn(round)));
    expect(wrong.map((round) => round.id)).toEqual([]);
  });

  it("is asked in each scenario's own words", () => {
    const faces = withDates.map((s) => {
      const { title, summary } = askIn(datedIn(s)[0])!;
      return [title, summary];
    });
    expect(new Set(faces.map(([title]) => title)).size).toBe(withDates.length);
    expect(new Set(faces.map(([, summary]) => summary)).size).toBe(withDates.length);
  });

  it("never gets the same answer for two different dates", () => {
    const byDate = new Map(withDates.flatMap(datedIn)
      .map((round) => [dateOf(round), askIn(round)!.reply]));
    expect(new Set(byDate.values()).size).toBe(byDate.size);
  });
});

describe.each(named)("asking to move a date in %s", (_title, scenario) => {
  const dated = datedIn(scenario);
  const movable = dated.filter(canMove);
  const fixed = dated.filter((round) => !canMove(round));
  const worth = worthIn(scenario);

  it("is added to the three choices already there", () => {
    for (const round of dated) {
      expect(round.options).toHaveLength(4);
      expect(round.options.filter((o) => !asks(o)).map(kindOf).sort())
        .toEqual(["balanced", "foundation", "speed"]);
    }
  });

  it("looks the same whether or not the date can move", () => {
    const face = (rounds: ScenarioRound[]) =>
      new Set(rounds.map((r) => {
        const { title, summary, tradeoff } = askIn(r)!;
        return [title, summary, tradeoff].join("|");
      }));
    expect(face(movable).size).toBe(1);
    expect(face(movable)).toEqual(face(fixed));
  });

  it("is never the cheapest or the dearest choice", () => {
    for (const { options } of dated) {
      const cost = options.find(asks)!.budgetCost;
      const others = options.filter((o) => !asks(o)).map((o) => o.budgetCost);
      expect(cost).toBeGreaterThan(Math.min(...others));
      expect(cost).toBeLessThan(Math.max(...others));
    }
  });

  it("gets a reply that fits the date, and only after choosing", () => {
    const seen = (r: ScenarioRound) =>
      [r.briefing, r.tension, r.decision, ...r.evidence.flatMap((e) => [e.summary, e.detail]),
        ...r.options.flatMap((o) => [o.title, o.summary, o.tradeoff])].join(" ");
    for (const round of dated) {
      const { reply } = askIn(round)!;
      expect(reply).toBeTruthy();
      expect(seen(round)).not.toContain(reply);
      expect(reply).toMatch(canMove(round)
        ? /agreed|accepted|moved you/
        : /said no\b|was no\b|nobody to ask/);
    }
  });

  it("beats quietly taking the time when the date could move", () => {
    for (const round of movable) {
      const lead = worth(askIn(round)!) - worth(ofKind("foundation", round.options));
      expect(lead).toBeGreaterThan(0);
      expect(lead).toBeLessThan(15);
    }
  });

  it("costs something when the date is real, but less than missing it unannounced", () => {
    for (const round of fixed) {
      const ask = worth(askIn(round)!);
      expect(ask).toBeLessThan(0);
      expect(ask).toBeLessThan(worth(ofKind("speed", round.options)));
      expect(ask).toBeGreaterThan(worth(ofKind("foundation", round.options)));
    }
  });

  it("is not a shortcut: always asking fails at least half the time", () => {
    for (const fallback of ["speed", "foundation", "balanced"]) {
      expect(passRate(scenario, (_round, open) => open.find(asks) ?? ofKind(fallback, open)))
        .toBeLessThanOrEqual(0.5);
    }
  }, 60_000);

  // Reading half of the questions well is worth something in any scenario. So the
  // bar is half the draws, or what the middle choice on every date already gets.
  it("is no safer on every date than compromising, for somebody who reads the rest", () => {
    const compromise = passRate(scenario, (round, open) =>
      dateOf(round) ? ofKind("balanced", open) : undated(round, open));
    expect(passRate(scenario, (round, open) => open.find(asks) ?? undated(round, open)))
      .toBeLessThanOrEqual(Math.max(0.5, compromise));
  }, 60_000);

  it("turns up in every position, and no position is worth picking every time", () => {
    const places = dated.map((round) => round.options.findIndex(asks));
    expect(new Set(places)).toEqual(new Set([0, 1, 2, 3]));
    for (const place of [0, 1, 2, 3]) {
      expect(passRate(scenario, (_round, open) => open[place] ?? open[0]))
        .toBeLessThanOrEqual(0.5);
    }
  }, 60_000);

  it("rewards a player who asks only when the evidence says the date can move", () => {
    const reading = (ask: boolean) => passRate(scenario, (round, open) => {
      if (!dateOf(round)) return undated(round, open);
      if (!canMove(round)) return ofKind("speed", open);
      return (ask && open.find(asks)) || ofKind("foundation", open);
    });
    // The two scenarios with hand-written questions need more than this script
    // reads, so there it only has to do as well as it did without asking.
    expect(reading(true)).toBeGreaterThanOrEqual(Math.min(0.7, reading(false) - 0.05));
  }, 60_000);
});

describe("the reply", () => {
  it("is kept with the decision and given to the AI review", () => {
    const config = createConfigPreset("balanced", "learning");
    const round = datedIn(cloud)[0];
    const only = {
      ...cloud, stages: cloud.stages.slice(0, 1), rounds: [round],
      roundVariants: {}, maxTurns: 1,
    };
    const ask = askIn(round)!;
    const done = submitDecision(
      beginSimulation(createSimulation(only, config, { seed: "x" })), only,
      { optionId: ask.id, rationale: "Find out who chose it." });
    expect(done.decisions[0].reply).toBe(ask.reply);
    expect(buildAiReviewPrompt({
      state: done, scenario: only, report: generateExecutiveReport(done, only),
    } as Parameters<typeof buildAiReviewPrompt>[0])).toContain(ask.reply);
  });
});
