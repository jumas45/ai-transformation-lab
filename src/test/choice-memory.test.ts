import { describe, expect, it } from "vitest";
import { applyMemory } from "../choice-memory";
import * as engine from "../engine";
import { speakerFor } from "../executives";
import type { PlayableScenario, ScenarioRound } from "../scenario";
import { builtInScenarios } from "../scenario-packs";

const scenario = builtInScenarios.find((s) => s.id === "agentic-ai-governance")!;
const poolAt = (i: number) => [
  scenario.rounds[i],
  ...scenario.roundVariants![scenario.stages[i].id],
];
const later = [1, 2, 3, 4].flatMap(poolAt);
const config = engine.calibrateConfigForScenario(
  engine.createConfigPreset("balanced", "learning"),
  scenario,
);

/** Plays a whole run, picking by index, and collects each round as shown. */
function play(seed: string, pick: (round: ScenarioRound, stage: number) => number) {
  let state = engine.beginSimulation(
    engine.createSimulation(scenario as PlayableScenario, config, { seed }),
  );
  const shown: ScenarioRound[] = [];
  while (state.phase !== "complete") {
    const stage = state.currentRoundIndex;
    const round = engine.resolveScenarioRound(scenario, state, stage);
    shown.push(round);
    const affordable = engine.openOptions(round, state.resources.budgetRemaining);
    state = engine.submitDecision(state, scenario, {
      optionId: affordable[pick(round, stage) % affordable.length].id,
      rationale: "Choice memory playthrough rationale.",
    });
    if (state.phase === "consequence") {
      state = engine.continueSimulation(state, scenario);
    }
  }
  return shown;
}

const seeds = Array.from({ length: 40 }, (_, i) => `memory-${i}`);
const runs = seeds.map((seed, n) => play(seed, (_, stage) => (n * 7 + stage * (n + 1)) % 3));

describe("earlier choices change later questions", () => {
  it("gives every later question a reaction to strength and to a gap", () => {
    for (const round of later) {
      expect(round.recall, round.id).toBeDefined();
    }
    const notes = later.flatMap((r) => [r.recall!.strength.note, r.recall!.gap.note]);
    expect(new Set(notes).size).toBe(48);
    for (const round of later) {
      expect(round.recall!.gap.note).toMatch(/(warns|objects?|asks|refuses?|says?)/);
    }
  });

  it("never removes or reprices an option", () => {
    for (const run of runs) {
      run.forEach((shown, stage) => {
        const base = poolAt(stage).find((r) => r.id === shown.id)!;
        expect(shown.options.map((o) => [o.id, o.budgetCost])).toEqual(
          base.options.map((o) => [o.id, o.budgetCost]),
        );
      });
    }
  });

  it("reaches most later questions, in both directions", () => {
    const shown = runs.flatMap((run) => run.slice(1));
    const reacted = shown.filter((r) => r.memory);
    expect(reacted.length / shown.length).toBeGreaterThan(0.6);
    expect(reacted.filter((r) => r.memory!.kind === "gap").length).toBeGreaterThan(20);
    expect(reacted.filter((r) => r.memory!.kind === "strength").length).toBeGreaterThan(20);
  });

  it("changes what an option does and names the choice behind it", () => {
    const round = runs.flatMap((run) => run.slice(1)).find((r) => r.memory)!;
    const base = later.find((r) => r.id === round.id)!;
    expect(round.memory!.cause.length).toBeGreaterThan(0);
    expect(round.options.map((o) => o.effects)).not.toEqual(
      base.options.map((o) => o.effects),
    );
    for (const option of round.options) {
      const metrics = option.effects.map((e) => e.metric);
      expect(new Set(metrics).size).toBe(metrics.length);
    }
  });

  it("credits a track record, not one choice, for the change", () => {
    const reacted = runs.flatMap((run) => run.slice(1)).filter((r) => r.memory);
    for (const round of reacted) {
      const { lead, cause } = round.memory!;
      expect(lead).toMatch(/^Your earlier choices on (ownership|controls|staff trust|evidence|technical groundwork)/);
      expect(lead).toContain(cause);
    }
  });

  it("claims no logs or data that a choice may not have produced", () => {
    const strengths = later.map((r) => r.recall!.strength.note).join(" ");
    expect(strengths).not.toMatch(/traces|your logs|data on past|measured results|identity and tool/i);
  });

  it("keeps dilemmas, options and prices the same in every scenario", () => {
    for (const other of builtInScenarios) {
      const pools = other.stages.map((stage, i) => [
        other.rounds[i],
        ...(other.roundVariants[stage.id] ?? []),
      ]);
      pools.forEach((pool, stage) =>
        pool.forEach((round) => {
          for (const kind of ["speed", "foundation"]) {
            const earlier = pools
              .slice(0, stage)
              .map((p) => p[0].options.find((o) => o.tags.includes(kind)) ?? p[0].options[0]);
            const shown = applyMemory(round, earlier);
            expect(shown.options.map((o) => [o.id, o.title, o.budgetCost])).toEqual(
              round.options.map((o) => [o.id, o.title, o.budgetCost]),
            );
          }
        }),
      );
    }
  });
});

describe("memory in every scenario", () => {
  const others = builtInScenarios.filter((s) => s.id !== scenario.id);
  const roundsFrom = (s: PlayableScenario, stage: number) => [
    s.rounds[stage],
    ...(s.roundVariants[s.stages[stage].id] ?? []),
  ];

  it.each(others.map((s) => [s.id, s] as const))(
    "%s remembers from the second stage on, in lines of its own",
    (_id, s) => {
      expect(roundsFrom(s, 0).some((r) => r.recall)).toBe(false);
      const lines = s.stages.slice(1).flatMap((_stage, i) => {
        const rounds = roundsFrom(s, i + 1);
        expect(rounds.every((r) => r.recall), `stage ${i + 2}`).toBe(true);
        return [rounds[0].recall!.strength.note, rounds[0].recall!.gap.note];
      });
      expect(new Set(lines).size).toBe(lines.length);
      for (const stage of s.stages.keys()) {
        for (const option of roundsFrom(s, stage).flatMap((r) => r.options)) {
          expect(Object.keys(option.marks ?? {}).length, option.id).toBeGreaterThan(0);
        }
      }
    },
  );

  it("shares no line between scenarios", () => {
    const lines = builtInScenarios.flatMap((s) =>
      [...new Set(s.stages.slice(1).flatMap((_stage, i) =>
        roundsFrom(s, i + 1).flatMap((r) => [r.recall!.strength.note, r.recall!.gap.note]),
      ))],
    );
    expect(new Set(lines).size).toBe(lines.length);
  });

  it("hears from every executive somewhere in a full run", () => {
    const speakers = new Set(
      others.flatMap((s) => s.rounds.slice(1).map((r) => speakerFor(r.recall!.theme).id)),
    );
    expect(speakers.size).toBe(5);
  });
});
