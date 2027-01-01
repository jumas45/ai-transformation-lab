import { describe, expect, it } from "vitest";
import {
  beginSimulation,
  calibrateConfigForScenario,
  continueSimulation,
  createConfigPreset,
  createSimulation,
  generateExecutiveReport,
  DEFAULT_SCORING_WEIGHTS,
  openOptions,
  resolveScenarioRound,
  submitDecision,
} from "../engine";
import { MOVABLE_DATES } from "../scenario-deadlines";
import { builtInScenarios } from "../scenario-packs";
import type { DecisionOption, PlayableScenario, ScenarioRound } from "../scenario";

/** A player who judges each stage must clearly beat one who repeats a habit. */
const MINIMUM_MARGIN = 1;
const SEEDS = ["content-analysis", "decision-model-suite", "seed-abc"];
const HAND_AUTHORED = ["silicon-horizon", "professional-services-billable-hour"];
const RATIONALE = "Decision margin probe rationale.";

type State = ReturnType<typeof createSimulation>;
type Habit = (options: DecisionOption[]) => DecisionOption;

function exactScore(state: State, scenario: PlayableScenario): number {
  const weights = scenario.scoringWeights ?? DEFAULT_SCORING_WEIGHTS;
  let sum = 0;
  let total = 0;
  for (const [key, weight] of Object.entries(weights)) {
    const value = state.metrics[key as keyof typeof weights];
    const inverted = key === "riskExposure" || key === "transformationDebt";
    sum += (inverted ? 100 - value : value) * weight;
    total += weight;
  }
  return sum / total;
}

function start(scenario: PlayableScenario, seed: string) {
  const config = calibrateConfigForScenario(
    createConfigPreset("balanced", "learning"),
    scenario,
  );
  return beginSimulation(createSimulation(scenario, config, { seed }));
}

const optionsFor = (scenario: PlayableScenario, state: State) =>
  openOptions(
    resolveScenarioRound(scenario, state, state.currentRoundIndex),
    state.resources.budgetRemaining,
  );

function advance(scenario: PlayableScenario, state: State, optionId: string) {
  const next = submitDecision(state, scenario, { optionId, rationale: RATIONALE });
  return next.phase === "consequence" ? continueSimulation(next, scenario) : next;
}

function playHabit(scenario: PlayableScenario, seed: string, habit: Habit) {
  let state = start(scenario, seed);
  while (state.phase !== "complete") {
    state = advance(scenario, state, habit(optionsFor(scenario, state)).id);
  }
  return exactScore(state, scenario);
}

function bestScore(scenario: PlayableScenario, state: State): number {
  if (state.phase === "complete") return exactScore(state, scenario);
  return Math.max(
    ...optionsFor(scenario, state).map((option) =>
      bestScore(scenario, advance(scenario, state, option.id)),
    ),
  );
}

/** Authored options carry no archetype tags, so their habit is positional. */
function habitsFor(scenario: PlayableScenario): Habit[] {
  if (HAND_AUTHORED.includes(scenario.id)) {
    return [0, 1, 2].map(
      (position) => (options) => options[position] ?? options[0],
    );
  }
  const tagged = (tag: string): Habit => (options) =>
    options.find((option) => option.tags.includes(tag)) ?? options[0];
  return [
    tagged("speed"),
    tagged("foundation"),
    (options) =>
      options.find(
        (option) =>
          !option.tags.includes("speed") && !option.tags.includes("foundation"),
      ) ?? options[0],
  ];
}

export function marginOf(scenario: PlayableScenario, seed: string): number {
  const habits = habitsFor(scenario).map((habit) =>
    playHabit(scenario, seed, habit),
  );
  return bestScore(scenario, start(scenario, seed)) - Math.max(...habits);
}

describe("judgment is worth more than habit", () => {
  it.each(builtInScenarios.map((scenario) => [scenario.id, scenario] as const))(
    "%s rewards reading each stage",
    (_id, scenario) => {
      const worst = Math.min(...SEEDS.map((seed) => marginOf(scenario, seed)));
      expect(worst).toBeGreaterThanOrEqual(MINIMUM_MARGIN);
    },
    60_000,
  );
});

/** Two dozen question mixes, enough that one lucky draw cannot carry a habit. */
const PASS_SEEDS = Array.from({ length: 24 }, (_, index) => `habit-${index}`);
const MAXIMUM_HABIT_PASS_RATE = 0.5;

/** How often one repeated habit meets every goal, without reading a question. */
export function habitPassRates(scenario: PlayableScenario): number[] {
  return habitsFor(scenario).map((habit) => {
    const passes = PASS_SEEDS.filter((seed) => {
      let state = start(scenario, seed);
      while (state.phase !== "complete") {
        const affordable = optionsFor(scenario, state);
        state = advance(scenario, state, habit(affordable).id);
      }
      return generateExecutiveReport(state, scenario).goalAttainment.allMet;
    });
    return passes.length / PASS_SEEDS.length;
  });
}

describe("a habit is not enough to pass", () => {
  it.each(builtInScenarios.map((scenario) => [scenario.id, scenario] as const))(
    "%s fails any single habit at least half the time",
    (_id, scenario) => {
      const rates = habitPassRates(scenario);
      expect(Math.max(...rates), `speed/build/middle ${rates.map((r) => r.toFixed(2))}`)
        .toBeLessThanOrEqual(MAXIMUM_HABIT_PASS_RATE);
    },
    60_000,
  );
});

type Rule = (round: ScenarioRound, affordable: DecisionOption[]) => DecisionOption;

const hasDate = (round: ScenarioRound) =>
  round.evidence.some((item) => item.title === "The date");
const kindOf = (option: DecisionOption) =>
  option.tags.includes("speed")
    ? "speed"
    : option.tags.includes("foundation")
      ? "foundation"
      : "balanced";
const kind = (wanted: string, options: DecisionOption[]) =>
  // Asking about the date is its own choice, with its own tests (ask-to-move.test.ts).
  options.find((option) => kindOf(option) === wanted && !option.tags.includes("ask")) ??
  options[0];
const byCost = (options: DecisionOption[]) =>
  [...options].sort((a, b) => a.budgetCost - b.budgetCost);

/** Rules a player could follow after glancing at a question, not reading it. */
const SHALLOW_RULES: Record<string, Rule> = {
  "date means fast, else build": (round, options) =>
    kind(hasDate(round) ? "speed" : "foundation", options),
  "date means fast, else middle": (round, options) =>
    kind(hasDate(round) ? "speed" : "balanced", options),
  "date means build, else middle": (round, options) =>
    kind(hasDate(round) ? "foundation" : "balanced", options),
  "date means middle, else build": (round, options) =>
    kind(hasDate(round) ? "balanced" : "foundation", options),
  "always first listed": (_round, options) => options[0],
  "always second listed": (_round, options) => options[1] ?? options[0],
  "always third listed": (_round, options) => options[2] ?? options[0],
  "always cheapest": (_round, options) => byCost(options)[0],
  "always dearest": (_round, options) => byCost(options)[options.length - 1],
};

describe("a glance is not enough to pass", () => {
  it.each(builtInScenarios.map((scenario) => [scenario.id, scenario] as const))(
    "%s fails every shallow rule at least half the time",
    (_id, scenario) => {
      const rates = Object.entries(SHALLOW_RULES).map(([name, rule]) => {
        const passes = PASS_SEEDS.filter((seed) => {
          let state = start(scenario, seed);
          while (state.phase !== "complete") {
            const round = resolveScenarioRound(scenario, state, state.currentRoundIndex);
            const affordable = openOptions(round, state.resources.budgetRemaining);
            state = advance(scenario, state, rule(round, affordable).id);
          }
          return generateExecutiveReport(state, scenario).goalAttainment.allMet;
        });
        return [name, passes.length / PASS_SEEDS.length] as const;
      });
      expect(rates.filter(([, rate]) => rate > MAXIMUM_HABIT_PASS_RATE)).toEqual([]);
    },
    60_000,
  );
});

/**
 * The option the evidence in each hand-written question supports, chosen by
 * reading the question and not by its effects.
 */
const SOUND_CHOICES = new Set([
  "focused-fab-pilot", "fund-data-foundation", "transparent-root-cause",
  "role-redesign", "balanced-scale-plan", "capacity-value-squad",
  "supplier-guardrailed-partnership", "ip-transparent-containment",
  "manager-operating-model", "downturn-protect-value-core",
  "bh-purpose-newwork", "bh-practice-willing", "bh-conf-disclose",
  "bh-comp-outcome", "bh-price-where-ready", "bh-vote-audited",
  "bh-purpose-var-position", "bh-practice-dep-promote",
  "bh-conf-var-enterprise", "bh-comp-letter-meet", "bh-price-var-counter",
  "bh-vote-press-audited",
]);
const SOUND_AGENT_CHOICES: Record<string, "speed" | "foundation" | "balanced"> = {
  policy: "balanced", "board-question": "speed", "vendor-agents": "balanced",
  "shadow-agents": "balanced", ambition: "speed", regulator: "foundation",
  "triage-or-refunds": "balanced", "coding-agent": "foundation",
  "finance-close": "foundation", "it-ops": "speed", "customer-chat": "foundation",
  "hr-screening": "speed", "shared-credentials": "foundation",
  injection: "foundation", gateway: "foundation", "kill-switch": "speed",
  "data-access": "speed", "multi-agent": "foundation",
  "approval-fatigue": "balanced", roles: "foundation", skills: "balanced",
  engineers: "speed", trust: "balanced", consultation: "speed",
  widen: "balanced", incident: "balanced", "scale-case": "balanced",
  "model-change": "speed", retire: "balanced", "operating-model": "speed",
};

/**
 * A player who reads: moves for a real date, takes the time when the date can
 * slip, pauses on a fresh warning and spares people who are already stretched.
 */
const readsTheQuestion: Rule = (round, options) => {
  const authored = options.find((option) => SOUND_CHOICES.has(option.id));
  if (authored) return authored;
  const agentic = round.id.match(/^agentic-ai-governance-stage-\d+-(.*)$/)?.[1];
  const key = Object.keys(SOUND_AGENT_CHOICES).find((name) => agentic?.endsWith(`-${name}`));
  if (key) return kind(SOUND_AGENT_CHOICES[key], options);
  const date = round.evidence.find((item) => item.title === "The date");
  if (date) {
    const movable = Object.values(MOVABLE_DATES).flat().includes(date.detail);
    return kind(movable ? "foundation" : "speed", options);
  }
  return kind(round.id.endsWith("-pressure-test") ? "foundation" : "balanced", options);
};

describe("reading the question is enough", () => {
  it.each(builtInScenarios.map((scenario) => [scenario.id, scenario] as const))(
    "%s rewards a player who reads at least 7 times in 10",
    (_id, scenario) => {
      const passes = PASS_SEEDS.filter((seed) => {
        let state = start(scenario, seed);
        while (state.phase !== "complete") {
          const round = resolveScenarioRound(scenario, state, state.currentRoundIndex);
          const affordable = openOptions(round, state.resources.budgetRemaining);
          state = advance(scenario, state, readsTheQuestion(round, affordable).id);
        }
        return generateExecutiveReport(state, scenario).goalAttainment.allMet;
      });
      expect(passes.length / PASS_SEEDS.length).toBeGreaterThanOrEqual(0.7);
    },
    60_000,
  );
});

describe("dates", () => {
  it("never says outright, before a choice, whether a date can move", () => {
    const summaries = builtInScenarios.flatMap((scenario) =>
      Object.values(scenario.roundVariants)
        .flat()
        .flatMap((round) => round.evidence)
        .filter((item) => item.title === "The date")
        .map((item) => item.summary),
    );
    expect(new Set(summaries).size).toBe(1);
  });
});
