import { describe, expect, it } from "vitest";
import * as engine from "../engine";
import { buildRunInsights, buildTrajectory, netEffects } from "../run-insights";
import { builtInScenarios } from "../scenario-packs";

const scenario = builtInScenarios.find((s) => s.id === "retail-margin-growth")!;
const config = engine.calibrateConfigForScenario(
  engine.createConfigPreset("balanced", "learning"),
  scenario,
);

function play(tag: string, seed = "insights") {
  let state = engine.beginSimulation(engine.createSimulation(scenario, config, { seed }));
  while (state.phase !== "complete") {
    const { options } = engine.resolveScenarioRound(scenario, state, state.currentRoundIndex);
    const option = options.find((o) => o.tags.includes(tag)) ?? options[0];
    state = engine.submitDecision(state, scenario, {
      optionId: option.id,
      rationale: `Reason given at stage ${state.currentRoundIndex + 1}.`,
    });
    if (state.phase === "consequence") state = engine.continueSimulation(state, scenario);
  }
  return state;
}
const fast = play("speed");
const careful = play("foundation");
const insightsOf = (state: typeof fast) =>
  buildRunInsights(state, scenario, engine.generateExecutiveReport(state, scenario));

describe("trajectory", () => {
  it("runs from the start to the final score, one point per stage", () => {
    const { points } = buildTrajectory(fast, scenario);
    expect(points).toHaveLength(scenario.stages.length + 1);
    expect(points[0].label).toBe("Start");
    expect(points.at(-1)!.score).toBe(engine.generateExecutiveReport(fast, scenario).overallScore);
    expect(points[1].choice).toBe(fast.decisions[0].optionTitle);
  });

  it("marks each stage where an earlier choice landed, naming the choice", () => {
    const { arrivals } = buildTrajectory(fast, scenario);
    expect(arrivals.length).toBeGreaterThan(0);
    const titles = fast.decisions.map((d) => d.optionTitle);
    for (const arrival of arrivals) {
      expect(titles).toContain(arrival.cause);
      expect(arrival.stage).toBeGreaterThan(1);
      expect(arrival.stage).toBeGreaterThan(titles.indexOf(arrival.cause) + 1);
    }
  });
});

describe("diagnosis", () => {
  it("finds the change that would have helped most, and it checks out", () => {
    const { turningPoint } = insightsOf(fast);
    expect(turningPoint).not.toBeNull();
    const index = turningPoint!.stage - 1;
    const replay = engine.buildCounterfactual(
      scenario, config, fast.decisions, index, turningPoint!.optionId,
    );
    expect(replay.alternateScore - replay.originalScore).toBe(turningPoint!.gain);
    expect(turningPoint!.gain).toBeGreaterThan(0);
  });

  it("starts the plan with a missed goal rather than the player's own pick", () => {
    const report = engine.generateExecutiveReport(fast, scenario);
    const missed = report.goalAttainment.goals.filter((g) => !g.met).map((g) => g.label);
    const { actionPlan } = insightsOf(fast);
    expect(missed.length).toBeGreaterThan(0);
    expect(missed.some((label) => actionPlan.thirty.startsWith(label))).toBe(true);
    for (const decision of fast.decisions) {
      expect(Object.values(actionPlan)).not.toContain(decision.action);
    }
  });

  it("gives different runs different advice", () => {
    const a = insightsOf(fast);
    const b = insightsOf(careful);
    expect(a.actionPlan).not.toEqual(b.actionPlan);
    expect(a.reflectionQuestions).not.toEqual(b.reflectionQuestions);
    expect(a.strengths).not.toEqual(b.strengths);
  });

  it("names a choice behind each strength and watchout", () => {
    const { strengths, watchouts } = insightsOf(fast);
    expect(strengths).toHaveLength(3);
    expect(watchouts).toHaveLength(3);
    const titles = fast.decisions.map((d) => d.optionTitle);
    expect(watchouts.some((text) => titles.some((title) => text.includes(title)))).toBe(true);
  });

  it("quotes the player's reason back in a question", () => {
    const { reflectionQuestions, turningPoint } = insightsOf(fast);
    expect(reflectionQuestions.join(" ")).toContain(
      fast.decisions[turningPoint!.stage - 1].rationale,
    );
  });
});

describe("net effects", () => {
  it("gives each score one total that matches how far it moved", () => {
    let repeated = 0;
    for (const scenario of builtInScenarios) {
      const config = engine.createConfigPreset("balanced", "learning");
      for (const pick of [0, 1, 2]) {
        let state = engine.beginSimulation(engine.createSimulation(scenario, config, { seed: `net-${pick}` }));
        while (state.phase !== "complete") {
          const round = engine.resolveScenarioRound(scenario, state, state.currentRoundIndex);
          const open = engine.openOptions(round, state.resources.budgetRemaining);
          const before = state.metrics;
          state = engine.submitDecision(state, scenario, {
            optionId: open[pick % open.length].id,
            rationale: "Net effect probe rationale.",
          });
          const applied = state.lastConsequence!.appliedEffects;
          const net = netEffects(applied);
          if (new Set(applied.map((e) => e.metric)).size < applied.length) repeated += 1;
          const moved = Object.fromEntries(
            Object.entries(state.metrics)
              .map(([key, value]) => [key, value - before[key as keyof typeof before]] as const)
              .filter(([, delta]) => delta !== 0),
          );
          expect(Object.fromEntries(net.map((e) => [e.metric, e.delta]))).toEqual(moved);
          expect(net).toHaveLength(Object.keys(moved).length);
          if (state.phase === "consequence") state = engine.continueSimulation(state, scenario);
        }
      }
    }
    expect(repeated).toBeGreaterThan(0);
  });
});
