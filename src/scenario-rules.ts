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
} from "./engine";
import { MEMORY_THEME_NAMES } from "./choice-memory";
import type {
  DecisionOption,
  MemoryTheme,
  PlayableScenario,
  ScenarioRound,
} from "./scenario";
import { kindOf } from "./scenario-memory";

/**
 * The rules the built-in scenarios are tested against, applied to a scenario
 * somebody else wrote (ADR-0044). Unlike `scenario-quality.ts`, which reads the
 * content, the habit check plays it. Nothing here stops an import.
 */

const GAMES = 24;
/**
 * The built-ins stay at or under half over hundreds of games. This is a little
 * looser because 24 games can land above the true rate by chance.
 */
const MAXIMUM_PASS_RATE = 0.6;
const MINIMUM_READER_RATE = 0.7;
const DATE_TITLE = "The date";
const RATIONALE = "Automatic check of the scenario rules.";

type Rule = (round: ScenarioRound, open: DecisionOption[]) => DecisionOption;

const byKind =
  (kind: ReturnType<typeof kindOf>): Rule =>
  (_round, open) =>
    open.find((option) => kindOf(option) === kind && !option.tags.includes("ask")) ??
    open[0];
const byPosition =
  (position: number): Rule =>
  (_round, open) =>
    open[position] ?? open[0];
const byCost = (open: DecisionOption[]) =>
  [...open].sort((a, b) => a.budgetCost - b.budgetCost);

const HABITS: [name: string, rule: Rule][] = [
  ["the fast option", byKind("speed")],
  ["the groundwork option", byKind("foundation")],
  ["the option between the two", byKind("balanced")],
  ["the first option listed", byPosition(0)],
  ["the second option listed", byPosition(1)],
  ["the third option listed", byPosition(2)],
  ["the cheapest option", (_round, open) => byCost(open)[0]],
  ["the most expensive option", (_round, open) => byCost(open)[open.length - 1]],
];

function meetsEveryGoal(scenario: PlayableScenario, seed: string, rule: Rule) {
  const config = calibrateConfigForScenario(
    createConfigPreset("balanced", "learning"),
    scenario,
  );
  let state = beginSimulation(createSimulation(scenario, config, { seed }));
  while (state.phase !== "complete") {
    const round = resolveScenarioRound(scenario, state, state.currentRoundIndex);
    const open = openOptions(round, state.resources.budgetRemaining);
    state = submitDecision(state, scenario, {
      optionId: rule(round, open).id,
      rationale: RATIONALE,
    });
    if (state.phase === "consequence") state = continueSimulation(state, scenario);
  }
  return generateExecutiveReport(state, scenario).goalAttainment.allMet;
}

const passes = (scenario: PlayableScenario, rule: Rule, games: number) =>
  Array.from({ length: games }, (_, game) => `rules-${game}`).filter((seed) =>
    meetsEveryGoal(scenario, seed, rule),
  ).length;

/** How often each habit meets every goal, out of `games` draws. */
export function habitPassRates(scenario: PlayableScenario, games = GAMES) {
  return HABITS.map(([name, rule]) => ({
    name,
    passed: passes(scenario, rule, games),
    games,
  }));
}

const pools = (scenario: PlayableScenario): ScenarioRound[][] =>
  scenario.stages.map((stage, index) => [
    ...(scenario.rounds[index] ? [scenario.rounds[index]] : []),
    ...(scenario.roundVariants[stage.id] ?? []),
  ]);

const millions = (amount: number) => `$${(amount / 1_000_000).toFixed(1)}M`;

function budgetWarnings(scenario: PlayableScenario): string[] {
  const costs = pools(scenario).map((pool) =>
    pool.map((round) => round.options.map((option) => option.budgetCost)),
  );
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const dearest = sum(costs.map((pool) => Math.max(...pool.flat())));
  // A run draws one question per stage, so the usual cost is the average one.
  const cheapest = sum(
    costs.map((pool) => sum(pool.map((c) => Math.min(...c))) / pool.length),
  );
  const budget = millions(scenario.startingCapital);
  if (dearest <= scenario.startingCapital) {
    return [
      `Money never runs out. Buying the most expensive option every time costs ${millions(dearest)} at most, and the budget is ${budget}. Lower startingCapital or raise the prices.`,
    ];
  }
  if (cheapest > scenario.startingCapital) {
    return [
      `Even the cheapest options usually cost ${millions(cheapest)} in total, more than the ${budget} budget. A careful player would still run out.`,
    ];
  }
  return [];
}

/** Wording that tells the player a date can move before they have looked. */
const GIVEAWAY =
  /\b(?:date|deadline)s?\b[^.]{0,40}\b(?:can|could|may|might) (?:move|slip|wait|shift)\b|\b(?:movable|moveable|flexible|arbitrary|artificial|self-imposed) (?:date|deadline)|\bno penalty\b/i;

const worth = (option: DecisionOption, scenario: PlayableScenario) =>
  [
    ...option.effects,
    ...(option.delayedEffects ?? []).flatMap((delayed) => delayed.effects),
  ].reduce((sum, { metric, delta }) => {
    const sign =
      metric === "riskExposure" || metric === "transformationDebt" ? -1 : 1;
    return sum + sign * delta * (scenario.scoringWeights?.[metric] ?? 12.5);
  }, 0);

function dateWarnings(scenario: PlayableScenario): string[] {
  const rounds = pools(scenario).flat();
  const dated = rounds.filter((round) => round.deadline);
  if (dated.length === 0) {
    // Hand-written scenarios may work their dates into the evidence instead.
    const mentioned = rounds.some((round) =>
      /\b(?:deadline|date|days|weeks|month|quarter)\b/i.test(
        [round.briefing, ...round.evidence.map((item) => item.detail)].join(" "),
      ),
    );
    return mentioned
      ? []
      : [
          "No question has a deadline, so waiting never costs anything. Give some questions a date somebody else set, and some a date that could move.",
        ];
  }

  const warnings: string[] = [];
  const kinds = new Set(dated.map((round) => round.deadline));
  if (kinds.size === 1) {
    const [only] = kinds;
    warnings.push(
      only === "real"
        ? "Every deadline is real, so “hurry when there is a date” always works. Give some questions a date that could move."
        : "Every deadline can move, so a player learns to ignore dates. Give some questions a date somebody else set.",
    );
  }

  const cards = dated.map((round) =>
    round.evidence.find((item) => item.title === DATE_TITLE),
  );
  dated.forEach((round, index) => {
    if (!cards[index]) {
      warnings.push(
        `"${round.title}" has a deadline but no evidence item titled “${DATE_TITLE}” saying who set it.`,
      );
    }
    const shown = [
      round.title,
      round.decision,
      round.tension,
      round.briefing,
      ...round.evidence.map((item) => item.summary),
      ...round.options.flatMap((o) => [o.title, o.summary, o.tradeoff]),
    ].join(" ");
    const amounts = cards[index]?.detail.match(/\$\d[\d.,]*(?:\s?(?:million|billion|M|K)\b)?/g) ?? [];
    const leaked = amounts.find((amount) => shown.includes(amount));
    if (leaked && !shown.includes(cards[index]!.detail)) {
      warnings.push(
        `"${round.title}" shows ${leaked} outside “${DATE_TITLE}”, which tells the player what the date is worth before they open it.`,
      );
    }
    if (cards[index] && shown.includes(cards[index].detail)) {
      warnings.push(
        `"${round.title}" repeats what “${DATE_TITLE}” says before the player opens it. Mention only that there is a date.`,
      );
    }
    if (round.deadline === "movable" && GIVEAWAY.test(shown)) {
      warnings.push(
        `"${round.title}" says outright that its date can move. Leave that to the detail of “${DATE_TITLE}”, for the player to find.`,
      );
    }

    const fast = round.options.find((option) => kindOf(option) === "speed");
    const ground = round.options.find(
      (option) => kindOf(option) === "foundation",
    );
    if (!fast || !ground) {
      warnings.push(
        `"${round.title}" has a deadline but not both a "speed" and a "foundation" option, so it cannot be checked. Tag them.`,
      );
      return;
    }
    const lead = worth(fast, scenario) - worth(ground, scenario);
    if (round.deadline === "real" && lead <= 0) {
      warnings.push(
        `"${round.title}" has a real deadline, but missing it costs nothing: "${ground.title}" is still worth more than "${fast.title}".`,
      );
    }
    if (round.deadline === "movable" && lead >= 0) {
      warnings.push(
        `"${round.title}" has a date that could move, but rushing to meet it still pays: "${fast.title}" is worth more than "${ground.title}".`,
      );
    }
  });
  if (new Set(cards.filter(Boolean).map((card) => card!.summary)).size > 1) {
    warnings.push(
      `The “${DATE_TITLE}” summaries differ, which can give away which dates are real. Use the same summary every time.`,
    );
  }
  return warnings;
}

function memoryWarnings(scenario: PlayableScenario): string[] {
  const stages = pools(scenario);
  if (!stages.flat().some((round) => round.recall)) {
    return [
      "The executives will not bring up earlier choices. An AI import can add this with a memory on each stage after the first and marks on each option.",
    ];
  }
  return stages.flatMap((pool, index) => {
    const theme: MemoryTheme | undefined = pool.find((round) => round.recall)
      ?.recall?.theme;
    if (!theme) return [];
    const earlier = stages
      .slice(0, index)
      .flat()
      .flatMap((round) => round.options.map((option) => option.marks?.[theme]));
    return earlier.some(Boolean)
      ? []
      : [
          `"${scenario.stages[index].title}" remembers ${MEMORY_THEME_NAMES[theme]}, but no earlier option builds or weakens it, so that memory never appears.`,
        ];
  });
}

function habitWarnings(scenario: PlayableScenario): string[] {
  return habitPassRates(scenario)
    .filter(({ passed, games }) => passed / games > MAXIMUM_PASS_RATE)
    .map(
      ({ name, passed, games }) =>
        `Always choosing ${name} meets every goal in ${passed} of ${games} test games. A player could win without reading. Change which option is right from question to question.`,
    );
}

function readerWarnings(scenario: PlayableScenario): string[] {
  if (!pools(scenario).flat().every((round) => round.evidenceFavors)) return [];
  const passed = passes(
    scenario,
    (round, open) =>
      open.find((option) => option.id === round.evidenceFavors) ?? byCost(open)[0],
    GAMES,
  );
  return passed / GAMES >= MINIMUM_READER_RATE
    ? []
    : [
        `Following the evidence meets every goal in only ${passed} of ${GAMES} test games. Make the option the evidence supports worth more, or affordable.`,
      ];
}

/**
 * Playing takes a noticeable fraction of a second, and the designer asks again
 * on every keystroke, so the last answer is kept until something played changes.
 */
let lastPlayed: { key: string; warnings: string[] } | undefined;
function playedWarnings(scenario: PlayableScenario): string[] {
  const { title: _t, summary: _s, mandate: _m, constraints: _c, ...played } = scenario;
  const key = JSON.stringify(played);
  if (lastPlayed?.key !== key) {
    lastPlayed = {
      key,
      warnings: [...habitWarnings(scenario), ...readerWarnings(scenario)],
    };
  }
  return lastPlayed.warnings;
}

export function assessScenarioRules(scenario: PlayableScenario): string[] {
  // A draft that is still being written has nothing to play yet.
  const stages = pools(scenario);
  const unfinished = stages.some(
    (pool) => pool.length === 0 || pool.some((r) => r.options.length === 0),
  );
  if (stages.length === 0 || unfinished) return [];
  return [
    ...budgetWarnings(scenario),
    ...dateWarnings(scenario),
    ...memoryWarnings(scenario),
    ...playedWarnings(scenario),
  ];
}
