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

/** The trial: one scenario lets a player ask whoever set a date to move it. */
const TRIAL = "saas-ai-scale";
const trial = builtInScenarios.find((s) => s.id === TRIAL)!;
const roundsOf = (s: PlayableScenario) =>
  s.stages.flatMap((stage, i) => [s.rounds[i], ...s.roundVariants[stage.id]]);
const dateOf = (round: ScenarioRound) =>
  round.evidence.find((item) => item.title === "The date")?.detail;
const canMove = (round: ScenarioRound) =>
  MOVABLE_DATES[TRIAL].includes(dateOf(round) ?? "");
const asks = (option: DecisionOption) => option.tags.includes("ask");
const askIn = (round: ScenarioRound) => round.options.find(asks);
const dated = roundsOf(trial).filter(dateOf);
const movable = dated.filter(canMove);
const fixed = dated.filter((round) => !canMove(round));

const worth = (option: DecisionOption) =>
  [...option.effects, ...(option.delayedEffects ?? []).flatMap((d) => d.effects)]
    .reduce((sum, { metric, delta }) => {
      const sign = ["riskExposure", "transformationDebt"].includes(metric) ? -1 : 1;
      return sum + sign * delta * trial.scoringWeights![metric] / 12.5;
    }, 0);
const ofKind = (kind: string, options: DecisionOption[]) =>
  options.find((o) => !asks(o) && kindOf(o) === kind) ?? options[0];

type Rule = (round: ScenarioRound, open: DecisionOption[]) => DecisionOption;
function passRate(rule: Rule, games = 150) {
  const config = calibrateConfigForScenario(
    createConfigPreset("balanced", "learning"), trial);
  let passed = 0;
  for (let game = 0; game < games; game += 1) {
    let state = beginSimulation(createSimulation(trial, config, { seed: `ask-${game}` }));
    while (state.phase !== "complete") {
      const round = resolveScenarioRound(trial, state, state.currentRoundIndex);
      const open = openOptions(round, state.resources.budgetRemaining);
      state = submitDecision(state, trial, {
        optionId: rule(round, open).id,
        rationale: "A long enough reason.",
      });
      if (state.phase === "consequence") state = continueSimulation(state, trial);
    }
    if (generateExecutiveReport(state, trial).goalAttainment.allMet) passed += 1;
  }
  return passed / games;
}

describe("asking to move a date", () => {
  it("is offered on every dated question in the trial scenario and nowhere else", () => {
    expect(movable.length).toBeGreaterThan(0);
    expect(fixed.length).toBeGreaterThan(0);
    expect(dated.filter((round) => !askIn(round))).toEqual([]);
    const elsewhere = builtInScenarios
      .flatMap((s) => (s === trial ? roundsOf(s).filter((r) => !dateOf(r)) : roundsOf(s)))
      .filter(askIn);
    expect(elsewhere.map((round) => round.id)).toEqual([]);
  });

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
      if (canMove(round)) expect(reply).toMatch(/agreed/);
      else expect(reply).toMatch(/\bno\b|nobody to ask/i);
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

  it.each(["speed", "foundation", "balanced"])(
    "is not a shortcut: always asking, else %s, fails at least half the time",
    (fallback) => {
      expect(passRate((_round, open) => open.find(asks) ?? ofKind(fallback, open)))
        .toBeLessThanOrEqual(0.5);
    },
    60_000,
  );

  it("is not a safe habit even for somebody who reads every other question", () => {
    const rate = passRate((round, open) =>
      open.find(asks) ??
        ofKind(round.id.endsWith("-pressure-test") ? "foundation" : "balanced", open));
    expect(rate).toBeLessThanOrEqual(0.5);
  }, 60_000);

  it.each([0, 1, 2, 3])("does not make position %i worth picking every time", (place) => {
    expect(passRate((_round, open) => open[place] ?? open[0])).toBeLessThanOrEqual(0.5);
  }, 60_000);

  it("turns up in every position", () => {
    const places = dated.map((round) => round.options.findIndex(asks));
    expect(new Set(places)).toEqual(new Set([0, 1, 2, 3]));
  });

  it("rewards a player who asks only when the evidence says the date can move", () => {
    const rate = passRate((round, open) => {
      if (dateOf(round)) {
        return (canMove(round) && open.find(asks)) || ofKind("speed", open);
      }
      return ofKind(round.id.endsWith("-pressure-test") ? "foundation" : "balanced", open);
    });
    expect(rate).toBeGreaterThanOrEqual(0.7);
  }, 60_000);

  it("keeps the reply with the decision and gives it to the AI review", () => {
    const config = createConfigPreset("balanced", "learning");
    const only = {
      ...trial, stages: trial.stages.slice(0, 1), rounds: [dated[0]],
      roundVariants: {}, maxTurns: 1,
    };
    const ask = askIn(dated[0])!;
    const done = submitDecision(
      beginSimulation(createSimulation(only, config, { seed: "x" })), only,
      { optionId: ask.id, rationale: "Find out who chose it." });
    expect(done.decisions[0].reply).toBe(ask.reply);
    expect(buildAiReviewPrompt({
      state: done, scenario: only, report: generateExecutiveReport(done, only),
    } as Parameters<typeof buildAiReviewPrompt>[0])).toContain(ask.reply);
  });
});
