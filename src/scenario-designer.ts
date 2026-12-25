import type {
  DecisionOption,
  MemoryReaction,
  PlayableScenario,
  ScenarioRound,
  ScenarioStage,
} from "./scenario";
import { BLANK_BASE_SCENARIO_ID, blankBaseScenario } from "./scenario";
import {
  DEFAULT_SCORING_WEIGHTS,
  getScenarioThresholdGuidance,
  resolveScoringWeights,
  type ScoringWeights,
  type ThresholdGuidance,
} from "./engine";

export type QuestionStatus = "draft" | "published" | "archived";
export type QuestionOrigin = "built-in" | "custom";

export interface QuestionReference {
  questionId: string;
  version: number;
}

export interface QuestionRevision extends QuestionReference {
  stageId: string;
  status: QuestionStatus;
  origin: QuestionOrigin;
  round: ScenarioRound;
  createdAt: string;
  updatedAt: string;
  clonedFrom?: QuestionReference;
}

export interface ScenarioQuestionReference extends QuestionReference {
  stageId: string;
}

export type ScenarioStatus = "draft" | "published" | "inactive";

export interface ScenarioDesign {
  id: string;
  scenarioId: string;
  version: number;
  status: ScenarioStatus;
  baseScenarioId: string;
  title: string;
  summary: string;
  industry?: string;
  mandate?: string;
  constraints?: string[];
  startingCapital?: number;
  /**
   * Where the organization already stands when the scenario opens. Optional so
   * a design inherits its base scenario's posture, which is what cloning a
   * built-in should do; stated explicitly when the author means a different
   * organization. The engine's absorption and compounding rules (ADR-0028)
   * read exactly these numbers, so this is not a narrative field.
   */
  startingMetrics?: PlayableScenario["startingMetrics"];
  stages: ScenarioStage[];
  questionRefs: ScenarioQuestionReference[];
  scoringWeights: ScoringWeights;
  thresholdGuidance?: ThresholdGuidance;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  clonedFrom?: {
    scenarioId: string;
    version: number;
  };
}

export const MIN_SCENARIO_STAGES = 2;
export const MAX_SCENARIO_STAGES = 15;

/**
 * Stage ids are the only key the question library matches a question to a stage
 * on, so they must be unique across scenarios, not just within one. Generic
 * `stage-1` ids made every from-scratch and AI-imported scenario share a
 * namespace, which surfaced one scenario's questions inside another's pools.
 */
export function scenarioStageId(designId: string, position: number): string {
  return `${designId}-stage-${position}`;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function revisionRoundId(questionId: string, version: number): string {
  return `${questionId}-v${version}`;
}

/**
 * Gives a round and everything in it new ids. Whatever points at an option by
 * id has to follow, or a copied question remembers without any effect.
 */
export function remapRoundIds(
  round: ScenarioRound,
  questionId: string,
  version: number,
): ScenarioRound {
  const roundId = revisionRoundId(questionId, version);
  const renamed = new Map(
    round.options.map((option, index) => [
      option.id,
      `${roundId}-choice-${index + 1}`,
    ]),
  );
  const follow = (reaction: MemoryReaction): MemoryReaction => ({
    ...reaction,
    changes: Object.fromEntries(
      Object.entries(reaction.changes).flatMap(([id, effects]) => {
        const next = renamed.get(id);
        return next ? [[next, clone(effects)]] : [];
      }),
    ),
  });
  const favored = round.evidenceFavors && renamed.get(round.evidenceFavors);
  const { evidenceFavors: _favored, ...rest } = clone(round);
  return {
    ...rest,
    id: roundId,
    ...(favored && { evidenceFavors: favored }),
    ...(round.recall && {
      recall: {
        ...clone(round.recall),
        strength: follow(round.recall.strength),
        gap: follow(round.recall.gap),
      },
    }),
    evidence: round.evidence.map((item, index) => ({
      ...clone(item),
      id: `${roundId}-evidence-${index + 1}`,
    })),
    options: round.options.map((option, index) => ({
      ...clone(option),
      id: `${roundId}-choice-${index + 1}`,
    })),
  };
}

/**
 * Question ids are internal identity, never authored by hand. Callers pass a
 * proposed base and every id already in use; the result is guaranteed free.
 */
export function uniqueQuestionId(
  base: string,
  taken: Iterable<string>,
): string {
  const used = new Set(taken);
  const seed = base.trim() || "question";
  let candidate = seed;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${seed}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export function questionRevisionKey(reference: QuestionReference): string {
  return `${reference.questionId}@${reference.version}`;
}

export function buildBuiltInQuestionLibrary(
  scenario: PlayableScenario,
): QuestionRevision[] {
  return scenario.rounds.flatMap((baseRound, index) => {
    const stageId = scenario.stages?.[index]?.id ?? baseRound.id;
    const rounds = [
      baseRound,
      ...(scenario.roundVariants[stageId] ??
        scenario.roundVariants[baseRound.id] ??
        []),
    ];
    return rounds.map((round) => ({
      questionId: round.id,
      version: 1,
      stageId,
      status: "published" as const,
      origin: "built-in" as const,
      round: clone(round),
      createdAt: "built-in",
      updatedAt: "built-in",
    }));
  });
}

export function cloneQuestion(
  source: QuestionRevision,
  newQuestionId: string,
  timestamp: string,
): QuestionRevision {
  return {
    questionId: newQuestionId,
    version: 1,
    stageId: source.stageId,
    status: "draft",
    origin: "custom",
    round: remapRoundIds(source.round, newQuestionId, 1),
    clonedFrom: {
      questionId: source.questionId,
      version: source.version,
    },
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createNextQuestionVersion(
  source: QuestionRevision,
  timestamp: string,
): QuestionRevision {
  const version = source.version + 1;
  return {
    questionId: source.questionId,
    version,
    stageId: source.stageId,
    status: "draft",
    origin: "custom",
    round: remapRoundIds(source.round, source.questionId, version),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function nextChoiceId(question: QuestionRevision): string {
  const usedIds = new Set(question.round.options.map((option) => option.id));
  let number = 1;
  let candidate = `${question.round.id}-choice-${number}`;
  while (usedIds.has(candidate)) {
    number += 1;
    candidate = `${question.round.id}-choice-${number}`;
  }
  return candidate;
}

export function addDecisionChoice(
  question: QuestionRevision,
): QuestionRevision {
  const option: DecisionOption = {
    id: nextChoiceId(question),
    title: "",
    summary: "",
    tradeoff: "",
    budgetCost: 0,
    effects: [],
    delayedEffects: [],
    tags: [],
    framework: "",
    coaching: "",
    action: "",
  };
  return {
    ...clone(question),
    round: {
      ...clone(question.round),
      options: [...clone(question.round.options), option],
    },
  };
}

export function removeDecisionChoice(
  question: QuestionRevision,
  optionId: string,
): QuestionRevision {
  if (question.round.options.length <= 2) {
    throw new Error("A question must keep at least two decision choices.");
  }
  if (!question.round.options.some((option) => option.id === optionId)) {
    throw new Error("The selected decision choice does not exist.");
  }
  const { evidenceFavors, ...round } = clone(question.round);
  return {
    ...clone(question),
    round: {
      ...round,
      ...(evidenceFavors && evidenceFavors !== optionId && { evidenceFavors }),
      options: question.round.options
        .filter((option) => option.id !== optionId)
        .map((option) => clone(option)),
    },
  };
}

export function validateQuestion(question: QuestionRevision): string[] {
  const errors: string[] = [];
  const round = question.round;

  if (!question.questionId.trim()) errors.push("Add a question ID.");
  if (!round.title.trim()) errors.push("Add a question title.");
  if (!round.decision.trim()) errors.push("Add the decision prompt.");
  if (!round.briefing.trim()) errors.push("Add the situation briefing.");
  if (!round.tension.trim()) errors.push("Add the strategic tension.");
  if (!round.stakeholder.trim()) errors.push("Add the primary stakeholder.");
  if (round.evidence.length === 0) errors.push("Add at least one evidence item.");
  if (round.options.length < 2) {
    errors.push("Add at least two decision choices.");
  }

  round.evidence.forEach((item, index) => {
    if (!item.title.trim() || !item.summary.trim() || !item.detail.trim()) {
      errors.push(`Complete evidence item ${index + 1}.`);
    }
  });

  round.options.forEach((option, index) => {
    if (
      !option.title.trim() ||
      !option.summary.trim() ||
      !option.tradeoff.trim()
    ) {
      errors.push(`Complete decision choice ${index + 1}.`);
    }
    if (option.budgetCost < 0) {
      errors.push(`Decision choice ${index + 1} cannot have a negative cost.`);
    }
    if (option.effects.length === 0) {
      errors.push(`Add at least one consequence to decision choice ${index + 1}.`);
    }
    if (!option.framework.trim()) {
      errors.push(`Add a framework mapping to decision choice ${index + 1}.`);
    }
    if (!option.coaching.trim()) {
      errors.push(`Add coaching to decision choice ${index + 1}.`);
    }
    if (!option.action.trim()) {
      errors.push(`Add a practical action to decision choice ${index + 1}.`);
    }
  });

  return errors;
}

export function publishQuestion(
  question: QuestionRevision,
  timestamp: string,
): QuestionRevision {
  const errors = validateQuestion(question);
  if (errors.length > 0) {
    throw new Error(errors.join(" "));
  }
  return {
    ...clone(question),
    status: "published",
    updatedAt: timestamp,
  };
}

export function createScenarioDesign(
  baseScenario: PlayableScenario,
  id: string,
  title: string,
  timestamp: string,
): ScenarioDesign {
  const builtIns = buildBuiltInQuestionLibrary(baseScenario);
  return {
    id,
    scenarioId: id,
    version: 1,
    status: "draft",
    baseScenarioId: baseScenario.id,
    title,
    summary: baseScenario.summary,
    stages: clone(
      baseScenario.stages ??
        baseScenario.rounds.map((round) => ({
          id: round.id,
          title: round.title,
        })),
    ),
    questionRefs: builtIns.map((question) => ({
      questionId: question.questionId,
      version: question.version,
      stageId: question.stageId,
    })),
    scoringWeights: clone(
      baseScenario.scoringWeights ?? DEFAULT_SCORING_WEIGHTS,
    ),
    thresholdGuidance: getScenarioThresholdGuidance(baseScenario),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

// A scenario authored from scratch. It is parented to the blank canvas rather
// than an industry scenario so nothing authored can leak in, and every content
// field is set explicitly to empty rather than left undefined to inherit.
export function createBlankScenarioDesign(
  id: string,
  title: string,
  timestamp: string,
): ScenarioDesign {
  return {
    id,
    scenarioId: id,
    version: 1,
    status: "draft",
    baseScenarioId: BLANK_BASE_SCENARIO_ID,
    title,
    summary: "",
    industry: "",
    mandate: "",
    constraints: [],
    startingCapital: blankBaseScenario.startingCapital,
    stages: [
      { id: scenarioStageId(id, 1), title: "Decision stage 1" },
      { id: scenarioStageId(id, 2), title: "Decision stage 2" },
    ],
    questionRefs: [],
    scoringWeights: { ...DEFAULT_SCORING_WEIGHTS },
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

// Builds a publishable-shaped question with no authored content. Blank
// scenarios have no built-in library to clone a template from, so the shape is
// constructed here rather than copied from an existing question.
export function createBlankQuestion(
  stageId: string,
  sequence: number,
  questionId: string,
  timestamp: string,
): QuestionRevision {
  const roundId = revisionRoundId(questionId, 1);
  const blankOption = (index: number): DecisionOption => ({
    id: `${roundId}-choice-${index}`,
    title: "",
    summary: "",
    tradeoff: "",
    budgetCost: 0,
    effects: [{ metric: "valueOutlook", delta: 0 }],
    delayedEffects: [],
    tags: [],
    framework: "",
    coaching: "",
    action: "",
  });

  return {
    questionId,
    version: 1,
    stageId,
    status: "draft",
    origin: "custom",
    round: {
      id: roundId,
      sequence,
      title: "",
      decision: "",
      tension: "",
      stakeholder: "",
      briefing: "",
      evidence: [
        {
          id: `${roundId}-evidence-1`,
          type: "brief",
          title: "",
          summary: "",
          detail: "",
        },
      ],
      options: [blankOption(1), blankOption(2)],
    },
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function publishScenarioDesign(
  design: ScenarioDesign,
  timestamp: string,
): ScenarioDesign {
  if (design.status !== "draft") {
    throw new Error("Only a draft scenario can be published.");
  }
  const errors = validateScenarioDesign(design);
  if (errors.length > 0) {
    throw new Error(errors.join(" "));
  }
  return {
    ...clone(design),
    status: "published",
    publishedAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createNextScenarioVersion(
  source: ScenarioDesign,
  id: string,
  timestamp: string,
): ScenarioDesign {
  if (source.status !== "published") {
    throw new Error("Create a new version from a published scenario.");
  }
  return {
    ...clone(source),
    id,
    version: source.version + 1,
    status: "draft",
    createdAt: timestamp,
    updatedAt: timestamp,
    publishedAt: undefined,
    clonedFrom: undefined,
  };
}

export function cloneScenarioDesign(
  source: ScenarioDesign,
  id: string,
  title: string,
  timestamp: string,
): ScenarioDesign {
  return {
    ...clone(source),
    id,
    scenarioId: id,
    version: 1,
    status: "draft",
    title,
    createdAt: timestamp,
    updatedAt: timestamp,
    publishedAt: undefined,
    clonedFrom: {
      scenarioId: source.scenarioId,
      version: source.version,
    },
  };
}

export function deactivateScenarioDesign(
  design: ScenarioDesign,
  timestamp: string,
): ScenarioDesign {
  if (design.status !== "published") {
    throw new Error("Only a published scenario can be made inactive.");
  }
  return {
    ...clone(design),
    status: "inactive",
    updatedAt: timestamp,
  };
}

export function reactivateScenarioDesign(
  design: ScenarioDesign,
  timestamp: string,
): ScenarioDesign {
  if (design.status !== "inactive") {
    throw new Error("Only an inactive scenario can be reactivated.");
  }
  return {
    ...clone(design),
    status: "published",
    updatedAt: timestamp,
  };
}

export function selectPlayableScenarioDesigns(
  designs: ScenarioDesign[],
): ScenarioDesign[] {
  const lineages = new Map<string, ScenarioDesign[]>();
  designs.forEach((design) => {
    const revisions = lineages.get(design.scenarioId) ?? [];
    revisions.push(design);
    lineages.set(design.scenarioId, revisions);
  });

  return [...lineages.values()].flatMap((revisions) => {
    const ordered = [...revisions].sort(
      (left, right) => right.version - left.version,
    );
    const latestReleased = ordered.find(
      (revision) => revision.status !== "draft",
    );
    if (latestReleased?.status === "inactive") return [];
    const published = ordered.find(
      (revision) => revision.status === "published",
    );
    return published ? [published] : [];
  });
}

function assertStage(stage: ScenarioStage): void {
  if (!stage.id.trim()) throw new Error("Add a stage ID.");
  if (!stage.title.trim()) throw new Error("Add a stage title.");
}

function assertUniqueStageId(
  design: ScenarioDesign,
  stageId: string,
): void {
  if (design.stages.some((stage) => stage.id === stageId)) {
    throw new Error("Stage IDs must be unique.");
  }
}

export function addScenarioStage(
  design: ScenarioDesign,
  stage: ScenarioStage,
  timestamp: string,
): ScenarioDesign {
  if (design.stages.length >= MAX_SCENARIO_STAGES) {
    throw new Error(`A scenario can contain at most ${MAX_SCENARIO_STAGES} stages.`);
  }
  assertStage(stage);
  assertUniqueStageId(design, stage.id);
  return {
    ...clone(design),
    stages: [...clone(design.stages), clone(stage)],
    updatedAt: timestamp,
  };
}

export function renameScenarioStage(
  design: ScenarioDesign,
  stageId: string,
  title: string,
  timestamp: string,
): ScenarioDesign {
  if (!title.trim()) throw new Error("Add a stage title.");
  if (!design.stages.some((stage) => stage.id === stageId)) {
    throw new Error("The selected stage does not exist.");
  }
  return {
    ...clone(design),
    stages: design.stages.map((stage) =>
      stage.id === stageId ? { ...clone(stage), title } : clone(stage),
    ),
    updatedAt: timestamp,
  };
}

export function duplicateScenarioStage(
  design: ScenarioDesign,
  sourceStageId: string,
  stage: ScenarioStage,
  timestamp: string,
): ScenarioDesign {
  if (design.stages.length >= MAX_SCENARIO_STAGES) {
    throw new Error(`A scenario can contain at most ${MAX_SCENARIO_STAGES} stages.`);
  }
  const sourceIndex = design.stages.findIndex(
    (candidate) => candidate.id === sourceStageId,
  );
  if (sourceIndex < 0) throw new Error("The selected stage does not exist.");
  assertStage(stage);
  assertUniqueStageId(design, stage.id);

  const stages = clone(design.stages);
  stages.splice(sourceIndex + 1, 0, clone(stage));
  const copiedReferences = design.questionRefs
    .filter((reference) => reference.stageId === sourceStageId)
    .map((reference) => ({ ...clone(reference), stageId: stage.id }));

  return {
    ...clone(design),
    stages,
    questionRefs: [...clone(design.questionRefs), ...copiedReferences],
    updatedAt: timestamp,
  };
}

export function moveScenarioStage(
  design: ScenarioDesign,
  stageId: string,
  direction: "up" | "down",
  timestamp: string,
): ScenarioDesign {
  const currentIndex = design.stages.findIndex((stage) => stage.id === stageId);
  if (currentIndex < 0) throw new Error("The selected stage does not exist.");
  const nextIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (nextIndex < 0 || nextIndex >= design.stages.length) return clone(design);

  const stages = clone(design.stages);
  [stages[currentIndex], stages[nextIndex]] = [
    stages[nextIndex],
    stages[currentIndex],
  ];
  return {
    ...clone(design),
    stages,
    updatedAt: timestamp,
  };
}

export function removeScenarioStage(
  design: ScenarioDesign,
  stageId: string,
  timestamp: string,
): ScenarioDesign {
  if (design.stages.length <= MIN_SCENARIO_STAGES) {
    throw new Error("A scenario must keep at least two stages.");
  }
  if (!design.stages.some((stage) => stage.id === stageId)) {
    throw new Error("The selected stage does not exist.");
  }
  return {
    ...clone(design),
    stages: design.stages.filter((stage) => stage.id !== stageId),
    questionRefs: design.questionRefs.filter(
      (reference) => reference.stageId !== stageId,
    ),
    updatedAt: timestamp,
  };
}

export function validateScenarioDesign(design: ScenarioDesign): string[] {
  const errors: string[] = [];
  if (!design.title.trim()) errors.push("Add a scenario name.");
  if (design.stages.length < MIN_SCENARIO_STAGES) {
    errors.push(`Add at least ${MIN_SCENARIO_STAGES} stages.`);
  }
  if (design.stages.length > MAX_SCENARIO_STAGES) {
    errors.push(`Use no more than ${MAX_SCENARIO_STAGES} stages.`);
  }

  const stageIds = new Set<string>();
  design.stages.forEach((stage) => {
    if (!stage.id.trim()) errors.push("Every stage needs an ID.");
    if (!stage.title.trim()) errors.push("Every stage needs a title.");
    if (stageIds.has(stage.id)) errors.push("Stage IDs must be unique.");
    stageIds.add(stage.id);
    if (
      !design.questionRefs.some(
        (reference) => reference.stageId === stage.id,
      )
    ) {
      errors.push(`Select at least one question for "${stage.title}".`);
    }
  });

  if (design.thresholdGuidance) {
    Object.entries(design.thresholdGuidance).forEach(([key, range]) => {
      if (range.min < 0 || range.max > 100) {
        errors.push(`${key} recommendations must stay between 0 and 100.`);
      }
      if (range.min > range.max) {
        errors.push(`${key} minimum cannot exceed its maximum.`);
      }
    });
  }
  // Every other metric value in the engine is clamped to 0-100, so a starting
  // posture outside it would silently become a different scenario on turn one.
  if (design.startingMetrics) {
    Object.entries(design.startingMetrics).forEach(([metric, value]) => {
      if (value < 0 || value > 100) {
        errors.push(`${metric} must start between 0 and 100.`);
      }
    });
  }

  const scoringWeights = resolveScoringWeights(design.scoringWeights);
  const weightValues = Object.values(scoringWeights);
  if (weightValues.some((value) => value < 0)) {
    errors.push("Scoring weights cannot be negative.");
  }
  const totalWeight = weightValues.reduce((sum, value) => sum + value, 0);
  if (Math.abs(totalWeight - 100) > 0.001) {
    errors.push("Scoring weights must total 100%.");
  }

  return [...new Set(errors)];
}

/** A scenario that pins question revisions, named for provenance display. */
export interface QuestionSource {
  title: string;
  questionRefs: QuestionReference[];
}

export interface ReusableQuestion {
  question: QuestionRevision;
  /** Every scenario already using this revision. Empty when nothing does. */
  sourceTitles: string[];
}

/**
 * Published revisions an author can pin into a stage, whichever scenario they
 * were written for. Stage ids are design-scoped (ADR-0017), so a stage's own
 * picker only ever offers its own questions; deliberate cross-scenario reuse
 * goes through here instead, where the source scenario is named.
 */
export function selectReusableQuestions(
  library: QuestionRevision[],
  sources: QuestionSource[],
  excludeKeys: Iterable<string>,
): ReusableQuestion[] {
  const excluded = new Set(excludeKeys);
  const titlesByKey = new Map<string, string[]>();
  sources.forEach((source) => {
    source.questionRefs.forEach((reference) => {
      const key = questionRevisionKey(reference);
      const titles = titlesByKey.get(key) ?? [];
      if (!titles.includes(source.title)) {
        titlesByKey.set(key, [...titles, source.title]);
      }
    });
  });

  return library
    .filter(
      (question) =>
        question.status === "published" &&
        !excluded.has(questionRevisionKey(question)),
    )
    .map((question) => ({
      question,
      sourceTitles: [
        ...(titlesByKey.get(questionRevisionKey(question)) ?? []),
      ].sort((left, right) => left.localeCompare(right)),
    }))
    .sort((left, right) => {
      const bySource = (left.sourceTitles[0] ?? "").localeCompare(
        right.sourceTitles[0] ?? "",
      );
      if (bySource !== 0) return bySource;
      return left.question.round.title.localeCompare(right.question.round.title);
    });
}

/**
 * Custom revisions no scenario pins and no visible stage lists. The library
 * panel lists questions by the open scenario's stage ids, so a question whose
 * stage belongs to a deleted or unrelated design appears nowhere at all — and is
 * therefore impossible to remove. `shownStageIds` are the stages already on
 * screen; their questions are omitted so nothing is listed twice. Built-ins are
 * excluded too: they belong to their pack and are never deletable.
 */
export interface LibraryStage extends ScenarioStage {
  /** Set when the stage came from a design rather than the base scenario. */
  scenarioTitle?: string;
}

/**
 * The stages the library panel groups questions under. The base scenario's own
 * stages are not enough: a from-scratch or AI-imported scenario is parented to
 * the blank canvas, which has no stages, so its questions would be listed
 * nowhere. Stages the designs brought with them are appended and attributed,
 * since several designs can share one stageless base.
 */
export function selectLibraryStages(
  baseScenario: PlayableScenario,
  designs: ScenarioDesign[],
): LibraryStage[] {
  const stages: LibraryStage[] = baseScenario.stages.map((stage) => ({
    ...clone(stage),
  }));
  const seen = new Set(stages.map((stage) => stage.id));

  designs.forEach((design) => {
    design.stages.forEach((stage) => {
      if (seen.has(stage.id)) return;
      seen.add(stage.id);
      stages.push({ ...clone(stage), scenarioTitle: design.title });
    });
  });

  return stages;
}

export function selectUnusedQuestions(
  library: QuestionRevision[],
  usedRefs: QuestionReference[],
  shownStageIds: Iterable<string> = [],
): QuestionRevision[] {
  const used = new Set(usedRefs.map((ref) => questionRevisionKey(ref)));
  const shown = new Set(shownStageIds);
  return library
    .filter(
      (question) =>
        question.origin === "custom" &&
        !used.has(questionRevisionKey(question)) &&
        !shown.has(question.stageId),
    )
    .sort((left, right) => {
      const byTitle = left.round.title.localeCompare(right.round.title);
      if (byTitle !== 0) return byTitle;
      return left.version - right.version;
    });
}

export function addQuestionToScenario(
  design: ScenarioDesign,
  question: QuestionRevision,
  timestamp: string,
): ScenarioDesign {
  if (question.status !== "published") {
    throw new Error("Publish the question before adding it to a scenario.");
  }
  const key = questionRevisionKey(question);
  if (
    design.questionRefs.some(
      (reference) => questionRevisionKey(reference) === key,
    )
  ) {
    return design;
  }
  return {
    ...clone(design),
    questionRefs: [
      ...design.questionRefs,
      {
        questionId: question.questionId,
        version: question.version,
        stageId: question.stageId,
      },
    ],
    updatedAt: timestamp,
  };
}

export function upgradeScenarioQuestion(
  design: ScenarioDesign,
  questionId: string,
  fromVersion: number,
  toVersion: number,
  timestamp: string,
): ScenarioDesign {
  let upgraded = false;
  const questionRefs = design.questionRefs.map((reference) => {
    if (
      reference.questionId === questionId &&
      reference.version === fromVersion
    ) {
      upgraded = true;
      return { ...reference, version: toVersion };
    }
    return reference;
  });

  if (!upgraded) {
    throw new Error("The scenario does not use the selected question version.");
  }

  return {
    ...clone(design),
    questionRefs,
    updatedAt: timestamp,
  };
}

export function materializeScenarioDesign(
  design: ScenarioDesign,
  baseScenario: PlayableScenario,
  library: QuestionRevision[],
): PlayableScenario {
  const byKey = new Map(
    library
      .filter((question) => question.status === "published")
      .map((question) => [questionRevisionKey(question), question]),
  );

  const stages =
    design.stages ??
    baseScenario.stages ??
    baseScenario.rounds.map((round) => ({
      id: round.id,
      title: round.title,
    }));
  const pools = stages.map((stage, stageIndex) => {
    const selected = design.questionRefs
      .filter((reference) => reference.stageId === stage.id)
      .map((reference) => byKey.get(questionRevisionKey(reference)))
      .filter((question): question is QuestionRevision => Boolean(question))
      .map((question) => ({
        ...clone(question.round),
        sequence: stageIndex + 1,
      }));

    if (selected.length === 0) {
      throw new Error(`Add at least one question to stage ${stageIndex + 1}.`);
    }
    return selected;
  });

  const rounds = pools.map((pool) => pool[0]);
  const roundVariants = rounds.reduce<Record<string, ScenarioRound[]>>(
    (variants, _round, index) => {
      variants[stages[index].id] = pools[index].slice(1);
      return variants;
    },
    {},
  );

  return {
    ...clone(baseScenario),
    id: design.id,
    version: design.updatedAt,
    title: design.title,
    summary: design.summary,
    industry: design.industry ?? baseScenario.industry,
    mandate: design.mandate ?? baseScenario.mandate,
    constraints: clone(design.constraints ?? baseScenario.constraints),
    startingCapital: design.startingCapital ?? baseScenario.startingCapital,
    startingMetrics: clone(
      design.startingMetrics ?? baseScenario.startingMetrics,
    ),
    scoringWeights: clone(
      design.scoringWeights ??
        baseScenario.scoringWeights ??
        DEFAULT_SCORING_WEIGHTS,
    ),
    thresholdGuidance:
      clone(design.thresholdGuidance) ??
      getScenarioThresholdGuidance(baseScenario),
    stages: clone(stages),
    maxTurns: stages.length,
    rounds,
    roundVariants,
  };
}
