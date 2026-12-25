import type { DecisionOption, MetricKey, PlayableScenario } from "./scenario";

/**
 * The content properties the generated built-in scenarios are held to, checked
 * statically so an imported or authored scenario can be told where it falls
 * short of them. Each check corresponds to a defect the built-ins were fixed
 * for; ADR-0026 to ADR-0035 record the reasons.
 *
 * These are necessary conditions, not sufficient ones: they catch a decision
 * that can never be the right call and a dimension the scenario cannot move,
 * but they cannot tell whether the balance between options is interesting.
 * That needs simulation — see `tools/README.md`.
 */

export const METRIC_KEYS: MetricKey[] = [
  "valueOutlook",
  "deliveryMomentum",
  "workforceTrust",
  "riskExposure",
  "governanceMaturity",
  "technicalResilience",
  "leadershipAlignment",
  "transformationDebt",
];

/** Higher is better for six metrics and worse for two, so signs are aligned. */
const INVERTED: MetricKey[] = ["riskExposure", "transformationDebt"];

/**
 * What an option is worth per metric, in one direction: positive is better for
 * the run. Delayed effects count toward the total — an option can be worth
 * taking for what it returns later rather than for what it does now.
 */
export function outcomeVector(option: DecisionOption): Record<MetricKey, number> {
  const vector = Object.fromEntries(
    METRIC_KEYS.map((metric) => [metric, 0]),
  ) as Record<MetricKey, number>;
  const all = [
    ...option.effects,
    ...(option.delayedEffects ?? []).flatMap((delayed) => delayed.effects),
  ];

  for (const effect of all) {
    const sign = INVERTED.includes(effect.metric) ? -1 : 1;
    vector[effect.metric] += sign * effect.delta;
  }

  return vector;
}

/** The metric where an option comes closest to the one that beats it. */
function closestMetric(option: DecisionOption, better: DecisionOption) {
  const mine = outcomeVector(option);
  const theirs = outcomeVector(better);
  return METRIC_KEYS.map((metric) => ({
    metric,
    behind: theirs[metric] - mine[metric],
  }))
    .filter(({ metric }) => mine[metric] !== 0 || theirs[metric] !== 0)
    .sort((a, b) => a.behind - b.behind)[0];
}

/** True when `option` is at least as good everywhere and better somewhere. */
function dominates(option: DecisionOption, other: DecisionOption): boolean {
  const left = outcomeVector(option);
  const right = outcomeVector(other);

  return (
    METRIC_KEYS.every((metric) => left[metric] >= right[metric]) &&
    METRIC_KEYS.some((metric) => left[metric] > right[metric])
  );
}

function everyRound(scenario: PlayableScenario) {
  return scenario.stages.flatMap((stage, index) => [
    ...(scenario.rounds[index] ? [scenario.rounds[index]] : []),
    ...(scenario.roundVariants[stage.id] ?? []),
  ]);
}

export function assessScenarioQuality(scenario: PlayableScenario): string[] {
  const warnings: string[] = [];
  const rounds = everyRound(scenario);
  const options = rounds.flatMap((round) => round.options);

  // The blank canvas starts every metric at the same placeholder. A scenario
  // that keeps it describes no particular organization: the engine's absorption
  // and compounding rules (ADR-0028) read the starting numbers, so a flat
  // posture makes every dimension equally ready and the same decision play the
  // same way here as in any other flat scenario.
  //
  // Checked before the options are, because it is a property of the scenario
  // rather than of its questions — a draft still being built should hear this
  // at the point it can still shape what gets written, not after.
  const starting = Object.values(scenario.startingMetrics);
  if (new Set(starting).size === 1) {
    warnings.push(
      `Every metric starts at ${starting[0]}. That is the blank canvas, not an organization — set startingMetrics to where this one actually stands, so what it is already strong and weak at changes which decisions pay.`,
    );
  }

  if (options.length === 0) return warnings;

  const withoutDelayed = options.filter(
    (option) => (option.delayedEffects ?? []).length === 0,
  );
  if (withoutDelayed.length > 0) {
    warnings.push(
      `${withoutDelayed.length} of ${options.length} options have no second-order consequence. A decision that is over the moment it is taken cannot teach sequencing — give each option a delayedEffects entry.`,
    );
  }

  for (const round of rounds) {
    for (const option of round.options) {
      const better = round.options.find(
        (candidate) =>
          candidate.id !== option.id && dominates(candidate, option),
      );
      if (better) {
        const { metric, behind } = closestMetric(option, better);
        warnings.push(
          `In "${round.title}", "${option.title}" is dominated by "${better.title}": it is worse or equal on every metric, so no situation makes it the right call. Make it clearly better at two things. It comes closest on ${metric}${behind > 0 ? `, ${behind} behind` : ", where they are level"}.`,
        );
      }
    }
  }

  // A scenario whose questions all offer the same effect vectors is one decision
  // asked repeatedly, however many stages it has. Only checked once there are
  // enough questions for the repetition to be a pattern rather than a coincidence.
  if (rounds.length >= 3) {
    const distinct = new Set(
      options.map((option) =>
        option.effects
          .map((effect) => `${effect.metric}:${effect.delta}`)
          .sort()
          .join("|"),
      ),
    );
    const perQuestion = Math.max(...rounds.map((round) => round.options.length));
    if (distinct.size <= perQuestion) {
      warnings.push(
        `All ${options.length} options across ${rounds.length} questions reduce to ${distinct.size} distinct sets of effects. Every question is asking the same thing with different words — change what the options do from stage to stage, not just what they are called.`,
      );
    }
  }

  const moved = new Set(
    options.flatMap((option) =>
      [
        ...option.effects,
        ...(option.delayedEffects ?? []).flatMap((delayed) => delayed.effects),
      ].map((effect) => effect.metric),
    ),
  );
  const inert = METRIC_KEYS.filter((metric) => !moved.has(metric));
  if (inert.length > 0) {
    warnings.push(
      `No option anywhere changes ${inert.join(", ")}. A run goal built on a metric that never moves is met by every player, whatever they decide.`,
    );
  }

  return warnings;
}
