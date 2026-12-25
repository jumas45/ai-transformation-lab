import type {
  DecisionOption,
  MemoryTheme,
  MetricEffect,
  ScenarioRound,
} from "./scenario";

/** Adds reaction effects to an option, summing deltas on the same metric. */
function combine(base: MetricEffect[], extra: MetricEffect[] = []): MetricEffect[] {
  const merged = base.map((effect) => ({ ...effect }));
  for (const effect of extra) {
    const same = merged.find((item) => item.metric === effect.metric);
    if (same) same.delta += effect.delta;
    else merged.push({ ...effect });
  }
  return merged.filter((effect) => effect.delta !== 0);
}

/** What each theme is called on screen. */
export const MEMORY_THEME_NAMES: Record<MemoryTheme, string> = { O: "ownership", C: "controls", P: "staff trust", E: "evidence", T: "technical groundwork" };

/**
 * Adjusts a question for what the player has already chosen. Options are never
 * removed or repriced: only what the player knows, and what each option does,
 * can change.
 */
export function applyMemory(
  round: ScenarioRound,
  earlier: DecisionOption[],
): ScenarioRound {
  const recall = round.recall;
  if (!recall) return round;

  const marked = earlier.filter((option) => option.marks?.[recall.theme]);
  const balance = marked.reduce(
    (total, option) => total + option.marks![recall.theme]!,
    0,
  );
  if (balance === 0) return round;

  const kind = balance > 0 ? "strength" : "gap";
  const reaction = recall[kind];
  const cause = [...marked]
    .reverse()
    .find((option) => Math.sign(option.marks![recall.theme]!) === Math.sign(balance))!;

  return {
    ...round,
    memory: {
      kind,
      theme: recall.theme,
      // The reaction follows from the running balance, so it must not be
      // pinned on one choice.
      lead: `Your earlier choices on ${MEMORY_THEME_NAMES[recall.theme]}, including “${cause.title}”`,
      note: reaction.note,
      cause: cause.title,
      ...(recall.reported && { reported: true as const }),
    },
    options: round.options.map((option) => ({
      ...option,
      effects: combine(option.effects, reaction.changes[option.id]),
    })),
  };
}
