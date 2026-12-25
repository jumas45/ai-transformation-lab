import type {
  DecisionOption,
  DelayedEffect,
  EvidenceItem,
  MetricEffect,
  MemoryTheme,
  MetricKey,
  PlayableScenario,
  ScenarioRound,
} from "./scenario";
import {
  DEFAULT_SCORING_WEIGHTS,
  getScenarioThresholdGuidance,
  type ScoringWeights,
  type ThresholdGuidance,
} from "./engine";
import {
  MAX_SCENARIO_STAGES,
  materializeScenarioDesign,
  scenarioStageId,
  uniqueQuestionId,
  validateQuestion,
  validateScenarioDesign,
  type QuestionRevision,
  type ScenarioDesign,
} from "./scenario-designer";
import { withRecall } from "./scenario-memory";
import { assessScenarioQuality } from "./scenario-quality";
import { assessScenarioRules } from "./scenario-rules";

/**
 * The friendly, LLM-facing authoring schema. It intentionally omits every
 * internal id, version, and reference: `blueprintToScenarioRecords` generates
 * those so a generative model only has to produce readable content.
 */
/** Theme names an author can read, mapped to the short ones the game uses. */
const THEMES = {
  ownership: "O",
  controls: "C",
  staffTrust: "P",
  evidence: "E",
  groundwork: "T",
} as const satisfies Record<string, MemoryTheme>;
export type BlueprintTheme = keyof typeof THEMES;
const isTheme = (value: unknown): value is BlueprintTheme =>
  typeof value === "string" && Object.hasOwn(THEMES, value);

export interface BlueprintEvidence {
  type: EvidenceItem["type"];
  title: string;
  summary: string;
  detail: string;
}

export interface BlueprintOption {
  title: string;
  summary: string;
  tradeoff: string;
  budgetCost: number;
  /** Planning note: where this option must win. The numbers decide, not this. */
  bestAt?: MetricKey[];
  effects: MetricEffect[];
  delayedEffects?: DelayedEffect[];
  tags?: string[];
  framework: string;
  coaching: string;
  action: string;
  /** What choosing this builds (1) or weakens (-1), for later stages. */
  marks?: Partial<Record<BlueprintTheme, 1 | -1>>;
}

export interface BlueprintQuestion {
  title: string;
  decision: string;
  tension: string;
  stakeholder: string;
  briefing: string;
  evidence: BlueprintEvidence[];
  options: BlueprintOption[];
  /** Author's notes, used to check the scenario and never shown in a run. */
  deadline?: "real" | "movable" | "none";
  /** Which option the evidence supports, counting from 1. */
  evidenceFavors?: number;
}

export interface BlueprintStage {
  title: string;
  /** What an executive says about earlier choices. Ignored on the first stage. */
  memory?: { theme: BlueprintTheme; strength: string; gap: string };
  questions: BlueprintQuestion[];
}

export interface ScenarioBlueprint {
  title: string;
  summary: string;
  industry?: string;
  mandate?: string;
  constraints?: string[];
  startingCapital?: number;
  /** Where the organization already stands. Omitted, it inherits the base. */
  startingMetrics?: PlayableScenario["startingMetrics"];
  scoringWeights?: ScoringWeights;
  thresholdGuidance?: ThresholdGuidance;
  stages: BlueprintStage[];
}

export interface BlueprintConversionOptions {
  id: string;
  baseScenario: PlayableScenario;
  timestamp: string;
  /** Question ids already in the library, so generated ids stay unique. */
  existingQuestionIds?: Iterable<string>;
}

export type BlueprintImportResult =
  | {
      ok: true;
      questions: QuestionRevision[];
      design: ScenarioDesign;
      /** Where the scenario falls short of the built-ins. Never blocks import. */
      warnings: string[];
    }
  | { ok: false; errors: string[] };

const EVIDENCE_TYPES: EvidenceItem["type"][] = [
  "brief",
  "financial",
  "risk",
  "people",
  "operations",
];

const METRIC_KEYS: MetricKey[] = [
  "valueOutlook",
  "deliveryMomentum",
  "workforceTrust",
  "riskExposure",
  "governanceMaturity",
  "technicalResilience",
  "leadershipAlignment",
  "transformationDebt",
];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

const isText = (value: unknown) => isString(value) && value.trim() !== "";

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

// ---------------------------------------------------------------------------
// Parsing: JSON + shape/type guards strong enough to make conversion safe.
// Content rules (empty fields, list lengths, weight totals) are deferred to the
// existing validateQuestion / validateScenarioDesign gates so there is a single
// source of truth for what makes a scenario valid.
// ---------------------------------------------------------------------------

/** Assistants often add a code fence or a sentence around the JSON. */
function withoutWrapping(raw: string): string {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  return raw.trimStart().startsWith("[") || start < 0 || end < start
    ? raw
    : raw.slice(start, end + 1);
}

export function parseScenarioBlueprint(raw: string): {
  blueprint?: ScenarioBlueprint;
  errors: string[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(withoutWrapping(raw));
  } catch {
    return { errors: ["The pasted text is not valid JSON."] };
  }

  const errors: string[] = [];

  if (!isObject(parsed)) {
    return { errors: ["The blueprint must be a JSON object."] };
  }
  if (!isString(parsed.title)) errors.push("The blueprint needs a title string.");
  if (!isString(parsed.summary)) {
    errors.push("The blueprint needs a summary string.");
  }
  if (!Array.isArray(parsed.stages)) {
    errors.push("The blueprint needs a stages array.");
  } else {
    parsed.stages.forEach((stage, stageIndex) => {
      validateStageShape(stage, stageIndex + 1, errors);
    });
  }

  if (parsed.scoringWeights !== undefined) {
    validateMetricSetShape(parsed.scoringWeights, "scoringWeights", errors);
  }
  if (parsed.startingMetrics !== undefined) {
    validateMetricSetShape(parsed.startingMetrics, "startingMetrics", errors);
  }
  if (parsed.startingCapital !== undefined && !isNumber(parsed.startingCapital)) {
    errors.push("startingCapital must be a number when provided.");
  }

  if (errors.length > 0) return { errors };
  return { blueprint: parsed as unknown as ScenarioBlueprint, errors: [] };
}

function validateStageShape(
  stage: unknown,
  position: number,
  errors: string[],
): void {
  if (!isObject(stage)) {
    errors.push(`Stage ${position} must be an object.`);
    return;
  }
  if (!isString(stage.title)) {
    errors.push(`Stage ${position} needs a title string.`);
  }
  if (stage.memory !== undefined) {
    const memory = stage.memory;
    if (!isObject(memory) || !isTheme(memory.theme)) {
      errors.push(
        `Stage ${position} memory theme must be one of ${Object.keys(THEMES).join(", ")}.`,
      );
    } else if (!isText(memory.strength) || !isText(memory.gap)) {
      errors.push(`Stage ${position} memory needs strength and gap text.`);
    }
  }
  if (!Array.isArray(stage.questions)) {
    errors.push(`Stage ${position} needs a questions array.`);
    return;
  }
  stage.questions.forEach((question, index) => {
    validateQuestionShape(question, position, index + 1, errors);
  });
}

function validateQuestionShape(
  question: unknown,
  stagePosition: number,
  position: number,
  errors: string[],
): void {
  const where = `Stage ${stagePosition} question ${position}`;
  if (!isObject(question)) {
    errors.push(`${where} must be an object.`);
    return;
  }
  (["title", "decision", "tension", "stakeholder", "briefing"] as const).forEach(
    (field) => {
      if (!isString(question[field])) {
        errors.push(`${where} needs a ${field} string.`);
      }
    },
  );
  if (
    question.deadline !== undefined &&
    !["real", "movable", "none"].includes(question.deadline as string)
  ) {
    errors.push(`${where} deadline must be "real", "movable" or "none".`);
  }
  if (question.evidenceFavors !== undefined) {
    const favored = question.evidenceFavors as number;
    const count = Array.isArray(question.options) ? question.options.length : 0;
    if (!Number.isInteger(favored) || favored < 1 || favored > count) {
      errors.push(
        `${where} evidenceFavors must be the number of one of its options, counting from 1.`,
      );
    }
  }
  if (!Array.isArray(question.evidence)) {
    errors.push(`${where} needs an evidence array.`);
  } else {
    question.evidence.forEach((item, index) =>
      validateEvidenceShape(item, where, index + 1, errors),
    );
  }
  if (!Array.isArray(question.options)) {
    errors.push(`${where} needs an options array.`);
  } else {
    question.options.forEach((item, index) =>
      validateOptionShape(item, where, index + 1, errors),
    );
  }
}

function validateEvidenceShape(
  item: unknown,
  where: string,
  position: number,
  errors: string[],
): void {
  if (!isObject(item)) {
    errors.push(`${where} evidence ${position} must be an object.`);
    return;
  }
  if (!EVIDENCE_TYPES.includes(item.type as EvidenceItem["type"])) {
    errors.push(
      `${where} evidence ${position} type must be one of ${EVIDENCE_TYPES.join(", ")}.`,
    );
  }
  (["title", "summary", "detail"] as const).forEach((field) => {
    if (!isString(item[field])) {
      errors.push(`${where} evidence ${position} needs a ${field} string.`);
    }
  });
}

function validateOptionShape(
  item: unknown,
  where: string,
  position: number,
  errors: string[],
): void {
  const label = `${where} option ${position}`;
  if (!isObject(item)) {
    errors.push(`${label} must be an object.`);
    return;
  }
  (
    ["title", "summary", "tradeoff", "framework", "coaching", "action"] as const
  ).forEach((field) => {
    if (!isString(item[field])) {
      errors.push(`${label} needs a ${field} string.`);
    }
  });
  if (!isNumber(item.budgetCost)) {
    errors.push(`${label} needs a numeric budgetCost.`);
  }
  if (!Array.isArray(item.effects)) {
    errors.push(`${label} needs an effects array.`);
  } else {
    item.effects.forEach((effect, index) =>
      validateEffectShape(effect, `${label} effect ${index + 1}`, errors),
    );
  }
  if (item.tags !== undefined) {
    if (
      !Array.isArray(item.tags) ||
      !item.tags.every((tag) => isString(tag))
    ) {
      errors.push(`${label} tags must be an array of strings when provided.`);
    }
  }
  if (
    item.marks !== undefined &&
    (!isObject(item.marks) ||
      !Object.entries(item.marks).every(
        ([theme, mark]) => isTheme(theme) && (mark === 1 || mark === -1),
      ))
  ) {
    errors.push(
      `${label} marks must give 1 or -1 to any of ${Object.keys(THEMES).join(", ")}.`,
    );
  }
  if (item.delayedEffects !== undefined) {
    if (!Array.isArray(item.delayedEffects)) {
      errors.push(`${label} delayedEffects must be an array when provided.`);
    } else {
      item.delayedEffects.forEach((delayed, index) =>
        validateDelayedEffectShape(delayed, `${label} delayed effect ${index + 1}`, errors),
      );
    }
  }
}

function validateEffectShape(
  effect: unknown,
  label: string,
  errors: string[],
): void {
  if (!isObject(effect)) {
    errors.push(`${label} must be an object.`);
    return;
  }
  if (!METRIC_KEYS.includes(effect.metric as MetricKey)) {
    errors.push(`${label} metric must be one of ${METRIC_KEYS.join(", ")}.`);
  }
  if (!isNumber(effect.delta)) {
    errors.push(`${label} needs a numeric delta.`);
  }
}

function validateDelayedEffectShape(
  delayed: unknown,
  label: string,
  errors: string[],
): void {
  if (!isObject(delayed)) {
    errors.push(`${label} must be an object.`);
    return;
  }
  if (!isNumber(delayed.afterRounds)) {
    errors.push(`${label} needs a numeric afterRounds.`);
  }
  if (!isString(delayed.label)) {
    errors.push(`${label} needs a label string.`);
  }
  if (!Array.isArray(delayed.effects)) {
    errors.push(`${label} needs an effects array.`);
  } else {
    delayed.effects.forEach((effect, index) =>
      validateEffectShape(effect, `${label} effect ${index + 1}`, errors),
    );
  }
}

/** Both scoringWeights and startingMetrics are one number per metric. */
function validateMetricSetShape(
  value: unknown,
  label: string,
  errors: string[],
): void {
  if (!isObject(value)) {
    errors.push(`${label} must be an object when provided.`);
    return;
  }
  METRIC_KEYS.forEach((key) => {
    if (!isNumber(value[key])) {
      errors.push(`${label}.${key} must be a number.`);
    }
  });
}

// ---------------------------------------------------------------------------
// Conversion: blueprint -> published question revisions + a draft scenario
// design that pins them, generating every id/version the internal model needs.
// ---------------------------------------------------------------------------

function toEvidence(
  item: BlueprintEvidence,
  roundId: string,
  index: number,
): EvidenceItem {
  return {
    id: `${roundId}-evidence-${index + 1}`,
    type: item.type,
    title: item.title,
    summary: item.summary,
    detail: item.detail,
  };
}

function toOption(
  option: BlueprintOption,
  roundId: string,
  index: number,
): DecisionOption {
  return {
    id: `${roundId}-choice-${index + 1}`,
    title: option.title,
    summary: option.summary,
    tradeoff: option.tradeoff,
    budgetCost: option.budgetCost,
    effects: option.effects.map((effect) => ({ ...effect })),
    delayedEffects: (option.delayedEffects ?? []).map((delayed) => ({
      ...delayed,
      effects: delayed.effects.map((effect) => ({ ...effect })),
    })),
    tags: option.tags ?? [],
    framework: option.framework,
    coaching: option.coaching,
    action: option.action,
    ...(option.marks && {
      marks: Object.fromEntries(
        Object.entries(option.marks).map(([theme, mark]) => [
          THEMES[theme as BlueprintTheme],
          mark,
        ]),
      ),
    }),
  };
}

function toRound(
  question: BlueprintQuestion,
  questionId: string,
  sequence: number,
  memory: BlueprintStage["memory"],
): ScenarioRound {
  const roundId = `${questionId}-v1`;
  const round: ScenarioRound = {
    id: roundId,
    sequence,
    title: question.title,
    decision: question.decision,
    tension: question.tension,
    stakeholder: question.stakeholder,
    briefing: question.briefing,
    evidence: question.evidence.map((item, index) =>
      toEvidence(item, roundId, index),
    ),
    options: question.options.map((option, index) =>
      toOption(option, roundId, index),
    ),
    ...(question.deadline &&
      question.deadline !== "none" && { deadline: question.deadline }),
    ...(question.evidenceFavors && {
      evidenceFavors: `${roundId}-choice-${question.evidenceFavors}`,
    }),
  };
  // Nothing comes before the first stage, so it has nothing to remember.
  return memory && sequence > 1
    ? withRecall(round, [THEMES[memory.theme], memory.strength, memory.gap])
    : round;
}

export function blueprintToScenarioRecords(
  blueprint: ScenarioBlueprint,
  options: BlueprintConversionOptions,
): { questions: QuestionRevision[]; design: ScenarioDesign } {
  const { id, baseScenario, timestamp } = options;
  const questions: QuestionRevision[] = [];
  const usedQuestionIds = new Set(options.existingQuestionIds ?? []);
  const stages = blueprint.stages.map((stage, stageIndex) => ({
    id: scenarioStageId(id, stageIndex + 1),
    title: stage.title,
  }));

  const questionRefs = blueprint.stages.flatMap((stage, stageIndex) => {
    const stageId = stages[stageIndex].id;
    return stage.questions.map((question, questionIndex) => {
      const questionId = uniqueQuestionId(
        `${id}-${stageId}-q${questionIndex + 1}`,
        usedQuestionIds,
      );
      usedQuestionIds.add(questionId);
      questions.push({
        questionId,
        version: 1,
        stageId,
        status: "published",
        origin: "custom",
        round: toRound(question, questionId, stageIndex + 1, stage.memory),
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      return { questionId, version: 1, stageId };
    });
  });

  const design: ScenarioDesign = {
    id,
    scenarioId: id,
    version: 1,
    status: "draft",
    baseScenarioId: baseScenario.id,
    title: blueprint.title,
    summary: blueprint.summary,
    industry: blueprint.industry ?? baseScenario.industry,
    mandate: blueprint.mandate ?? baseScenario.mandate,
    constraints: blueprint.constraints ?? [...baseScenario.constraints],
    startingCapital: blueprint.startingCapital ?? baseScenario.startingCapital,
    startingMetrics: blueprint.startingMetrics
      ? { ...blueprint.startingMetrics }
      : undefined,
    stages,
    questionRefs,
    scoringWeights: blueprint.scoringWeights ?? { ...DEFAULT_SCORING_WEIGHTS },
    thresholdGuidance:
      blueprint.thresholdGuidance ?? getScenarioThresholdGuidance(baseScenario),
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  return { questions, design };
}

// ---------------------------------------------------------------------------
// Import: parse -> convert -> validate with the same gates a hand-built
// scenario must pass. Only returns records when everything is valid.
// ---------------------------------------------------------------------------

export function importScenarioBlueprint(
  raw: string,
  options: BlueprintConversionOptions,
): BlueprintImportResult {
  const parsed = parseScenarioBlueprint(raw);
  if (!parsed.blueprint) {
    return { ok: false, errors: parsed.errors };
  }

  const { questions, design } = blueprintToScenarioRecords(
    parsed.blueprint,
    options,
  );

  const errors: string[] = [];
  let warnings: string[] = [];
  questions.forEach((question) => {
    validateQuestion(question).forEach((error) =>
      errors.push(`${question.round.title || question.questionId}: ${error}`),
    );
  });
  validateScenarioDesign(design).forEach((error) => errors.push(error));

  if (errors.length === 0) {
    try {
      const assemble = () =>
        materializeScenarioDesign(design, options.baseScenario, questions);
      // Goals set from the base scenario can be far too easy or out of reach.
      if (!parsed.blueprint.thresholdGuidance) {
        design.thresholdGuidance = getScenarioThresholdGuidance({
          ...assemble(),
          thresholdGuidance: undefined,
        });
      }
      const scenario = assemble();
      warnings = [
        ...assessScenarioQuality(scenario),
        ...assessScenarioRules(scenario),
      ];
    } catch (error) {
      errors.push(
        error instanceof Error
          ? error.message
          : "The scenario could not be assembled.",
      );
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors: [...new Set(errors)] };
  }
  return { ok: true, questions, design, warnings };
}

// ---------------------------------------------------------------------------
// Prompt generation for Claude / ChatGPT / Gemini.
// ---------------------------------------------------------------------------

/**
 * A complete, valid blueprint embedded in the generated prompt as a worked
 * example. A test imports this exact object, so the prompt can never advertise
 * a shape the parser and validation gates reject.
 */
export const SCENARIO_BLUEPRINT_EXAMPLE: ScenarioBlueprint = {
  title: "Meridian Health AI Rollout",
  summary: "An invented regional hospital network brings AI into clinical documentation while protecting patients and clinician trust.",
  industry: "Healthcare",
  mandate: "Give clinicians back time within 12 months without weakening patient safety.",
  constraints: [
    "Strict patient-data privacy",
    "Clinicians tired of change",
    "Three record systems that do not match",
  ],
  startingCapital: 9_500_000,
  startingMetrics: {
    valueOutlook: 38,
    deliveryMomentum: 32,
    workforceTrust: 44,
    riskExposure: 36,
    governanceMaturity: 50,
    technicalResilience: 40,
    leadershipAlignment: 46,
    transformationDebt: 38,
  },
  scoringWeights: {
    valueOutlook: 8.5,
    deliveryMomentum: 12.5,
    workforceTrust: 16.5,
    riskExposure: 16.5,
    governanceMaturity: 12.5,
    technicalResilience: 12.5,
    leadershipAlignment: 8.5,
    transformationDebt: 12.5,
  },
  stages: [
    {
      title: "Choose where to start",
      questions: [
        {
          title: "AI notes for two departments",
          decision: "Decide how to start using AI for clinical notes.",
          tension: "Starting now versus building the safety review first",
          stakeholder: "Chief Medical Officer",
          briefing: "Clinicians in two departments dictate their notes to an outside service. The board wants AI to take over that work, and 14 small pilots already compete for the same 6 informatics staff.",
          deadline: "real",
          evidenceFavors: 2,
          evidence: [
            {
              type: "operations",
              title: "Pilot audit",
              summary: "3 of the 14 pilots have a named clinical owner.",
              detail: "The other 11 report to nobody in particular. Both departments that lose the service are among the 3 with an owner.",
            },
            {
              type: "brief",
              title: "The date",
              summary: "What the team has been told about timing.",
              detail: "The transcription supplier closes the service in 8 weeks and has already released its staff. If nothing replaces it, 212 clinicians go back to typing notes after their shifts.",
            },
          ],
          options: [
            {
              title: "Set up the safety review office first",
              summary: "Agree one review path, data rules and owners before any department switches.",
              tradeoff: "Every later launch is safer, and no department uses AI notes this quarter.",
              budgetCost: 4_000_000,
              bestAt: [
                "governanceMaturity",
                "transformationDebt",
              ],
              effects: [
                { metric: "governanceMaturity", delta: 9 },
                { metric: "technicalResilience", delta: 7 },
                { metric: "riskExposure", delta: -3 },
                { metric: "deliveryMomentum", delta: -7 },
                { metric: "workforceTrust", delta: -8 },
              ],
              delayedEffects: [
                {
                  afterRounds: 2,
                  label: "Shared rules cut rework in later launches.",
                  effects: [
                    { metric: "deliveryMomentum", delta: 3 },
                    { metric: "transformationDebt", delta: -5 },
                  ],
                },
              ],
              tags: [
                "foundation",
              ],
              marks: {
                controls: 1,
                groundwork: 1,
                staffTrust: -1,
              },
              framework: "Foundations before scale",
              coaching: "Safety work is worth doing. Here the supplier had set a date nobody in the hospital could move, so clinicians paid for the wait.",
              action: "List what each month of waiting costs, and who pays it.",
            },
            {
              title: "Switch both departments to AI notes now",
              summary: "Launch in both departments, with their named owners checking a sample each day.",
              tradeoff: "Clinicians get the tool first, and the review rules are written while they work.",
              budgetCost: 3_000_000,
              bestAt: [
                "deliveryMomentum",
                "workforceTrust",
              ],
              effects: [
                { metric: "valueOutlook", delta: 7 },
                { metric: "deliveryMomentum", delta: 11 },
                { metric: "workforceTrust", delta: 6 },
                { metric: "leadershipAlignment", delta: 3 },
                { metric: "riskExposure", delta: 5 },
                { metric: "transformationDebt", delta: 4 },
              ],
              delayedEffects: [
                {
                  afterRounds: 1,
                  label: "Measured time savings give the board a first result.",
                  effects: [
                    { metric: "valueOutlook", delta: 4 },
                    { metric: "leadershipAlignment", delta: 3 },
                  ],
                },
              ],
              tags: [
                "speed",
              ],
              marks: {
                staffTrust: 1,
                evidence: 1,
                controls: -1,
              },
              framework: "Matching pace to a real deadline",
              coaching: "The date belonged to the supplier and missing it had a cost. Both departments had owners, so moving fast was a reasoned risk.",
              action: "Ask who set the date and what is lost if it passes.",
            },
            {
              title: "Start with one department",
              summary: "Switch the smaller department and compare it with the other for a quarter.",
              tradeoff: "Less can go wrong, and one department learns for both.",
              budgetCost: 1_600_000,
              bestAt: [
                "riskExposure",
                "transformationDebt",
              ],
              effects: [
                { metric: "valueOutlook", delta: 4 },
                { metric: "deliveryMomentum", delta: 1 },
                { metric: "workforceTrust", delta: -2 },
                { metric: "governanceMaturity", delta: 5 },
                { metric: "riskExposure", delta: -2 },
                { metric: "transformationDebt", delta: -3 },
              ],
              delayedEffects: [
                {
                  afterRounds: 1,
                  label: "One department has numbers and the other has questions.",
                  effects: [
                    { metric: "valueOutlook", delta: 3 },
                    { metric: "leadershipAlignment", delta: -2 },
                  ],
                },
              ],
              tags: [
                "pilot",
              ],
              marks: {
                evidence: 1,
                staffTrust: -1,
              },
              framework: "Bounded pilots",
              coaching: "A small start is often right. It was weaker here because the second department had the same date and an owner ready.",
              action: "Check whether a pilot group leaves someone else without cover.",
            },
          ],
        },
      ],
    },
    {
      title: "Answer a safety signal",
      memory: {
        theme: "controls",
        strength: "The review path you set up caught this in a day. I can tell the board exactly how.",
        gap: "We found this by luck. Nobody can show me who was supposed to check it.",
      },
      questions: [
        {
          title: "The AI left out an allergy",
          decision: "Decide how to respond to an error in an AI-written note.",
          tension: "Closing the matter versus fixing what allowed it",
          stakeholder: "Chief Risk Officer",
          briefing: "An AI-written note left out a penicillin allergy. A pharmacist caught it and nobody was harmed. Clinicians want to know what happens next.",
          deadline: "movable",
          evidenceFavors: 3,
          evidence: [
            {
              type: "risk",
              title: "Incident review",
              summary: "Low-confidence notes were not sent for a second check.",
              detail: "A sample of 400 notes found 9 more with the same gap. All came from the same unchecked step.",
            },
            {
              type: "brief",
              title: "The date",
              summary: "What the team has been told about timing.",
              detail: "The CEO asked for the incident to be closed in 2 weeks, before a board dinner. The board has not asked for it, and its next formal meeting is 9 weeks away.",
            },
          ],
          options: [
            {
              title: "Patch it and reopen",
              summary: "Correct the model setting, tell the affected team and carry on with the rollout.",
              tradeoff: "The rollout keeps its pace, and the checking step stays as it is.",
              budgetCost: 1_200_000,
              bestAt: [
                "deliveryMomentum",
                "valueOutlook",
              ],
              effects: [
                { metric: "deliveryMomentum", delta: 10 },
                { metric: "valueOutlook", delta: 5 },
                { metric: "leadershipAlignment", delta: 6 },
                { metric: "riskExposure", delta: 5 },
                { metric: "workforceTrust", delta: -4 },
                { metric: "transformationDebt", delta: 4 },
              ],
              delayedEffects: [
                {
                  afterRounds: 1,
                  label: "Two more departments go live, and one finds the same gap.",
                  effects: [
                    { metric: "valueOutlook", delta: 4 },
                    { metric: "riskExposure", delta: 2 },
                  ],
                },
              ],
              tags: [
                "speed",
              ],
              marks: {
                controls: -1,
                staffTrust: -1,
              },
              framework: "Containment",
              coaching: "The two weeks matched a dinner, not a rule or a patient need. Rushing left the cause in place.",
              action: "Before rushing, ask who picked the date and whether it can change.",
            },
            {
              title: "Pay outside reviewers for a quarter",
              summary: "Bring in clinical reviewers to check every AI note while the rollout continues.",
              tradeoff: "Every note is checked, at a high price for each one.",
              budgetCost: 3_800_000,
              bestAt: [
                "riskExposure",
                "deliveryMomentum",
              ],
              effects: [
                { metric: "riskExposure", delta: -12 },
                { metric: "workforceTrust", delta: 3 },
                { metric: "deliveryMomentum", delta: 6 },
                { metric: "valueOutlook", delta: -5 },
                { metric: "transformationDebt", delta: 3 },
              ],
              delayedEffects: [
                {
                  afterRounds: 1,
                  label: "The board hears that every note was checked, by people who then leave.",
                  effects: [
                    { metric: "leadershipAlignment", delta: 5 },
                    { metric: "technicalResilience", delta: -3 },
                  ],
                },
              ],
              tags: [
                "partner",
              ],
              marks: {
                controls: 1,
                ownership: -1,
              },
              framework: "Buying capacity",
              coaching: "Outside help covers a gap. It does not close one that comes from how the work is set up.",
              action: "Write down who owns the check after the contract ends.",
            },
            {
              title: "Pause and rebuild the checking step",
              summary: "Stop AI notes in the affected workflow, share the findings and add a second check for low-confidence notes.",
              tradeoff: "Clinicians type for five weeks while the step is rebuilt.",
              budgetCost: 3_200_000,
              bestAt: [
                "governanceMaturity",
                "technicalResilience",
              ],
              effects: [
                { metric: "governanceMaturity", delta: 9 },
                { metric: "workforceTrust", delta: 6 },
                { metric: "technicalResilience", delta: 6 },
                { metric: "riskExposure", delta: -7 },
                { metric: "deliveryMomentum", delta: -8 },
              ],
              delayedEffects: [
                {
                  afterRounds: 1,
                  label: "The second check cuts corrections in every department.",
                  effects: [
                    { metric: "deliveryMomentum", delta: 5 },
                    { metric: "transformationDebt", delta: -5 },
                  ],
                },
              ],
              tags: [
                "foundation",
              ],
              marks: {
                controls: 1,
                staffTrust: 1,
                groundwork: 1,
              },
              framework: "Incident response that fixes the cause",
              coaching: "Nobody would have been harmed by a later date, and 9 more notes had the same gap. That made time the better purchase.",
              action: "Publish what went wrong and what now checks it.",
            },
          ],
        },
      ],
    },
    {
      title: "Decide what grows",
      memory: {
        theme: "staffTrust",
        strength: "Clinicians tell me they were told the truth last time. They will try this with you.",
        gap: "Two departments heard about the last change from patients. They will not volunteer again.",
      },
      questions: [
        {
          title: "Nine departments ask for AI notes",
          decision: "Decide which departments get AI notes next.",
          tension: "Reach versus proof",
          stakeholder: "Chief Operating Officer",
          briefing: "Nine departments have asked for AI notes. Results so far come from two of them, and support staff are fully booked.",
          deadline: "none",
          evidenceFavors: 1,
          evidence: [
            {
              type: "financial",
              title: "Results by department",
              summary: "Notes take 31% less time where a lead clinician reviews them weekly.",
              detail: "4 of the 9 departments have a lead clinician ready to do that. In the other 5, a trial week saved 4%.",
            },
            {
              type: "people",
              title: "Support desk load",
              summary: "The support team can train 4 departments this quarter.",
              detail: "Each launch took 60 hours of training. There is no money set aside for more trainers.",
            },
          ],
          options: [
            {
              title: "Grow in the four that have a lead",
              summary: "Launch where a lead clinician is ready and publish the results for the other five.",
              tradeoff: "Five departments wait for a later round.",
              budgetCost: 2_000_000,
              bestAt: [
                "workforceTrust",
                "leadershipAlignment",
              ],
              effects: [
                { metric: "valueOutlook", delta: 8 },
                { metric: "workforceTrust", delta: 6 },
                { metric: "leadershipAlignment", delta: 5 },
                { metric: "deliveryMomentum", delta: 4 },
                { metric: "riskExposure", delta: -2 },
              ],
              delayedEffects: [
                {
                  afterRounds: 1,
                  label: "Two more departments name a lead so they can join.",
                  effects: [
                    { metric: "deliveryMomentum", delta: 3 },
                    { metric: "workforceTrust", delta: 2 },
                  ],
                },
              ],
              tags: [
                "focus",
              ],
              marks: {
                evidence: 1,
                staffTrust: 1,
              },
              framework: "Scale what has been shown to work",
              coaching: "The figures say the weekly review makes the difference, and support can cover four launches.",
              action: "Name the condition that made it work, then grow only where it exists.",
            },
            {
              title: "Merge the three record systems first",
              summary: "Join the record systems so one AI service can serve every department.",
              tradeoff: "The next launches get easier, and nine departments wait.",
              budgetCost: 3_000_000,
              bestAt: [
                "technicalResilience",
                "transformationDebt",
              ],
              effects: [
                { metric: "technicalResilience", delta: 12 },
                { metric: "governanceMaturity", delta: 6 },
                { metric: "transformationDebt", delta: -8 },
                { metric: "deliveryMomentum", delta: -7 },
                { metric: "valueOutlook", delta: -4 },
                { metric: "leadershipAlignment", delta: -2 },
              ],
              delayedEffects: [
                {
                  afterRounds: 1,
                  label: "One system replaces three sets of fixes.",
                  effects: [
                    { metric: "technicalResilience", delta: 2 },
                    { metric: "deliveryMomentum", delta: 2 },
                  ],
                },
              ],
              tags: [
                "foundation",
              ],
              marks: {
                groundwork: 1,
              },
              framework: "Platform investment",
              coaching: "The merge will matter, but nothing in the evidence says the records are what limits results today.",
              action: "Tie platform money to the next launch it makes possible.",
            },
            {
              title: "Launch in all nine",
              summary: "Give every department the tool this quarter with an online guide.",
              tradeoff: "Every department gets a turn, and support is spread across nine.",
              budgetCost: 4_500_000,
              bestAt: [
                "deliveryMomentum",
                "valueOutlook",
              ],
              effects: [
                { metric: "deliveryMomentum", delta: 13 },
                { metric: "valueOutlook", delta: 10 },
                { metric: "leadershipAlignment", delta: 3 },
                { metric: "riskExposure", delta: 7 },
                { metric: "workforceTrust", delta: -3 },
                { metric: "transformationDebt", delta: 5 },
              ],
              delayedEffects: [
                {
                  afterRounds: 1,
                  label: "Usage climbs in four departments and fades in five.",
                  effects: [
                    { metric: "valueOutlook", delta: 3 },
                    { metric: "workforceTrust", delta: -3 },
                  ],
                },
              ],
              tags: [
                "speed",
              ],
              marks: {
                staffTrust: -1,
                evidence: -1,
                controls: -1,
              },
              framework: "Broad rollout",
              coaching: "Reach is not use. The trial week had already shown what happens without a lead clinician.",
              action: "Count people who use the tool every week, not licenses.",
            },
          ],
        },
      ],
    },
  ],
};

export const DEFAULT_QUESTIONS_PER_STAGE = 4;

/**
 * Stage bounds the AI generator asks for. The floor is tighter than
 * MIN_SCENARIO_STAGES because a generated scenario should cover a full
 * executive arc, while hand-built drafts may legitimately stay smaller. The
 * ceiling is MAX_SCENARIO_STAGES so a generated blueprint always imports.
 */
export const MIN_BLUEPRINT_STAGES = 4;
export const DEFAULT_BLUEPRINT_STAGES = 5;

export interface BlueprintPromptInput {
  description: string;
  stageCount?: number;
  questionsPerStage?: number;
  industry?: string;
  title?: string;
  mandate?: string;
  constraints?: string[];
  startingCapital?: number;
}

/** The JSON format. Sent with the first prompt and again with every fix. */
const BLUEPRINT_SCHEMA = `## Schema (types shown as comments)
{
  "title": string,
  "summary": string,
  "industry": string,            // optional
  "mandate": string,             // optional
  "constraints": string[],       // optional
  "startingCapital": number,     // optional, e.g. 30000000
  "startingMetrics": { "valueOutlook": number, "deliveryMomentum": number, "workforceTrust": number, "riskExposure": number, "governanceMaturity": number, "technicalResilience": number, "leadershipAlignment": number, "transformationDebt": number }, // each 0-100, not all the same
  "scoringWeights": { "valueOutlook": number, "deliveryMomentum": number, "workforceTrust": number, "riskExposure": number, "governanceMaturity": number, "technicalResilience": number, "leadershipAlignment": number, "transformationDebt": number }, // must total exactly 100
  "stages": [
    {
      "title": string,
      "memory": { "theme": "ownership" | "controls" | "staffTrust" | "evidence" | "groundwork", "strength": string, "gap": string }, // every stage except the first
      "questions": [
        {
          "title": string,
          "decision": string,
          "tension": string,
          "stakeholder": string,
          "briefing": string,
          "deadline": "real" | "movable" | "none",   // never shown to the player
          "evidenceFavors": number,                    // 1, 2 or 3; never shown to the player
          "evidence": [ { "type": string, "title": string, "summary": string, "detail": string } ],
          "options": [
            {
              "title": string,
              "summary": string,
              "tradeoff": string,
              "budgetCost": number,
              "bestAt": [string, string],   // two metric names, decided before the effects
              "effects": [ { "metric": string, "delta": number } ],
              "delayedEffects": [ { "afterRounds": number, "label": string, "effects": [ { "metric": string, "delta": number } ] } ],
              "tags": string[],
              "marks": { "controls": 1, "staffTrust": -1 },   // any of "ownership", "controls", "staffTrust", "evidence", "groundwork", each 1 (builds it) or -1 (weakens it)
              "framework": string,
              "coaching": string,
              "action": string
            }
          ]
        }
      ]
    }
  ]
}`;

const inMillions = (amount: number) => `$${(amount / 1_000_000).toFixed(1)}M`;

export function buildScenarioBlueprintPrompt(input: BlueprintPromptInput): string {
  const requestedStages = input.stageCount;
  const stageCount = requestedStages
    ? Math.min(
        Math.max(Math.floor(requestedStages), MIN_BLUEPRINT_STAGES),
        MAX_SCENARIO_STAGES,
      )
    : DEFAULT_BLUEPRINT_STAGES;
  const stageGuidance = `Produce exactly ${stageCount} stages.`;
  const questionsPerStage =
    input.questionsPerStage && input.questionsPerStage >= 1
      ? Math.floor(input.questionsPerStage)
      : DEFAULT_QUESTIONS_PER_STAGE;
  const questionGuidance =
    questionsPerStage === 1
      ? "Give every stage exactly 1 question."
      : `Give every stage exactly ${questionsPerStage} questions: the first is the primary round and the rest are alternate variants of the SAME decision (same stakeholder and tension, different framing, evidence, and options) so repeat plays vary.`;
  // Every framing line is optional: an author who supplies nothing but a
  // description gets a prompt that leaves those choices to the assistant.
  const constraints = (input.constraints ?? [])
    .map((constraint) => constraint.trim())
    .filter(Boolean);
  const framing = [
    input.industry?.trim() ? `Target industry: ${input.industry.trim()}` : "",
    input.title?.trim() ? `Use this scenario name: ${input.title.trim()}` : "",
    input.mandate?.trim()
      ? `Executive mandate to honor: ${input.mandate.trim()}`
      : "",
    constraints.length > 0
      ? `Known constraints to respect:\n${constraints
          .map((constraint) => `- ${constraint}`)
          .join("\n")}`
      : "",
    input.startingCapital && input.startingCapital > 0
      ? `Investment envelope: ${Math.floor(input.startingCapital)} USD — size every option's budgetCost against it.`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
  const framingBlock = framing ? `\n${framing}` : "";
  const envelope =
    input.startingCapital && input.startingCapital > 0
      ? Math.floor(input.startingCapital)
      : undefined;
  const share = envelope
    ? `Here that is ${inMillions(envelope / stageCount)} per stage`
    : "Choose the envelope first, then divide it by the number of stages";

  return `You are an expert designer of executive decision-intelligence simulations for enterprise AI transformation. Generate ONE complete scenario as a single JSON object that exactly matches the schema below. Your output will be imported automatically and rejected if it is not valid, so follow every rule.

## The situation to model
${input.description.trim()}${framingBlock}

## The eight metrics
Every decision option changes some of these 0–100 metrics via whole-number deltas. Six are positive (higher is better); two are negative and scored inverted (LOWER is better): riskExposure and transformationDebt.
- valueOutlook — expected business value and ROI of the transformation.
- deliveryMomentum — speed and reliability of delivering AI work.
- workforceTrust — employee confidence, adoption, and morale.
- riskExposure — security, compliance, and operational risk (lower is better).
- governanceMaturity — controls, accountability, and decision rights.
- technicalResilience — data, architecture, and platform readiness.
- leadershipAlignment — executive and board consensus on the plan.
- transformationDebt — accumulated shortcuts and rework (lower is better).

## Content rules
- ${stageGuidance} Stages are ordered; a run walks them top to bottom.
- ${questionGuidance}
- Each question needs: title, decision, tension, stakeholder, briefing, at least 2 evidence items, 3 options, "deadline" and "evidenceFavors".
- Each evidence item has: type (one of brief, financial, risk, people, operations), title, summary, detail — all non-empty.
- Each option has: title, summary, tradeoff, budgetCost (integer ≥ 0), 1+ effects, framework, coaching, action — all non-empty text.
- Each effect is { "metric": <one of the eight metric names>, "delta": <whole number, roughly -15..15> }. Give every option a distinct risk/reward profile; do not make every option strictly positive.
- Optional at the top level: "thresholdGuidance". Omit it to accept sensible defaults.
- WRITE IN PLAIN WORDS. Short sentences, concrete nouns, no jargon or slogans. An executive from another industry should follow every line. Give each question at least one figure.
- INVENT EVERYTHING. Do not name or imply real companies, people, products, laws or incidents, and do not cite sources, studies or statistics as if they were real.

## The organization — set both of these, they are what make the scenario specific
- "startingMetrics" — where the organization already stands before the first decision, one whole number 0–100 per metric. This is not flavour: the same decision pays differently depending on it. A bank that opens at governanceMaturity 52 and deliveryMomentum 30 has already built the controls and needs to show delivery; a startup at 28 and 56 is the reverse, and scaling early will cost it more than it returns. Give this organization a real shape — two or three clear strengths and two or three clear weaknesses, most values between 25 and 60. Do NOT start every metric at the same number, and do not make it uniformly strong or uniformly weak.
- "scoringWeights" — this organization's scorecard: what its board actually counts, one number per metric totalling exactly 100. Boards do not weigh all eight equally. A regulator-facing organization counts governanceMaturity and riskExposure and discounts deliveryMomentum; a growth business counts valueOutlook and deliveryMomentum and discounts governanceMaturity. Start from 12.5 each and move roughly 4 points onto the two or three that this industry is judged on, taking the same total off the ones it is not. The result must still total exactly 100.
- The two work together. A player scored on what their board counts, starting from where their organization actually is, faces a different decision than the same question would pose anywhere else — which is the entire point of writing a scenario for a specific situation.

## Decision quality — what separates a scenario worth playing from a quiz
The simulation is only as good as the tradeoffs in it. A scenario is imported with a warning if it breaks any of these.
- NO OPTION MAY BE DOMINATED. An option is dominated when another option in the same question is at least as good on every one of the eight metrics once delayed effects are counted. A dominated option is never the right answer in any situation, so offering it teaches nothing. For every option, be able to name the situation in which a competent executive would choose it.
- DECIDE WHAT EACH OPTION IS BEST AT BEFORE YOU WRITE ITS NUMBERS. Put two metrics in "bestAt". For the two options the evidence does not favor, name two metrics on which that option ends at least 4 better than the favored one, delayed effects included. Then write effects that make it true. The usual mistake is the third option (outside help, a small pilot, stopping the work), written as a weaker version of the favored one. Outside help can end safer or sooner. Stopping can end with the least risk. A small pilot can end with the least debt.
- GIVE EVERY OPTION AT LEAST ONE "delayedEffects" ENTRY: { "afterRounds": 1 or 2, "label": string, "effects": [ ... ] }. Consequences that all land in the round the decision is taken remove the reason to think ahead. Note that effects due after the final stage never arrive, so scheduling something 2 rounds out is itself a bet on there being time.
- MAKE THE THREE SHAPES PAY DIFFERENTLY. A fast, expansive option should return the most and return it soonest (afterRounds 1), paid for with riskExposure and transformationDebt now. Foundation work (governanceMaturity, technicalResilience) should cost deliveryMomentum now and repay it two rounds later. A bounded, careful option should return least but cost least. Whether the fast option is right then depends on what the organization has already built — which is the decision you are asking the player to make.
- MOVE EVERY METRIC SOMEWHERE. Each of the eight must be changed by some option in the scenario, workforceTrust included. A run goal built on a metric no decision touches is met by every player whatever they do.
- CHANGE THE MOVES FROM STAGE TO STAGE. Committing, building, and scaling are not the only three answers, and offering exactly those three at every question makes a scenario one lesson repeated. Other real moves: buy the capability from a partner (fast value and momentum, paid for in technicalResilience and transformationDebt, and a dependency that bites later); stop a workstream and redirect its capacity (gives up valueOutlook and deliveryMomentum now to clear transformationDebt and riskExposure, and returns capacity two rounds on). Pick the moves that a leader would actually be weighing at that point in the story.
- LET EACH STAGE MOVE ITS OWN DIMENSION. The options in a stage about bringing the workforce along should move workforceTrust more than options elsewhere do; a stage about governing risk should move riskExposure; a stage about defending the next investment should move valueOutlook and leadershipAlignment. What the decision is about is what it should change.
- VARY THE NUMBERS between questions. Do not reuse one effect profile with the nouns changed.

## What makes a player read the question
A player who follows a shortcut must not win. The import plays the scenario with each of these habits and warns if one meets every goal most of the time.
- NO SINGLE HABIT MAY WIN. Always choosing the fast option, always choosing groundwork, always choosing the middle option, always choosing the first (or second, or third) option listed, always choosing the cheapest and always choosing the most expensive must each fail in most games. So the right answer has to change kind from question to question: across the scenario, let the fast option, the groundwork option and a third kind each be right about a third of the time, including among the variants of one stage.
- LET THE EVIDENCE DECIDE. Each question's evidence supports one option. Set "evidenceFavors" to its number (1 for the first option listed). Its net worth must be the highest of the three, by 10 to 20 over each of the others, so a player who follows the evidence in every question meets every goal. Net worth is the sum of the deltas on the six positive metrics, minus the deltas on riskExposure and transformationDebt, delayed effects included. Do not go above 20: when the favored option is better at everything, the question has no tradeoff left. The favored option must cost something real as well, so give it at least one clear loss. A competent executive could defend all three: no strawman options.
- VARY THE POSITION of the favored option. Across the scenario it should be listed first, second and third about equally often, and it should be the cheapest option about a third of the time.
- TAG THE KIND. Give exactly one option in each question the tag "speed" (commit now) and exactly one the tag "foundation" (build or fix first). The remaining option has neither tag.

## Deadlines: some are real and some could move
- WAITING MUST HAVE A PRICE. Give at least half the questions a date. Mark each question "deadline": "real", "movable" or "none", and use both real and movable dates in the scenario, in no pattern.
- "real": somebody outside the organization's control set the date and something specific is lost if it passes. Name who set it and what is lost, with an amount or a count. The fast option must be worth at least 10 more in net worth than the groundwork option, because groundwork arrives too late.
- "movable": somebody inside chose the date for convenience (an all-hands meeting, a tidy quarter), or a seller keeps extending it. Nothing is lost if it moves. The groundwork option must be worth at least 10 more than the fast option: rushing to meet it costs trust, value or risk.
- BOTH KINDS LOOK THE SAME until the player opens the evidence. For every dated question include one evidence item with "title" exactly "The date" and "summary" exactly "What the team has been told about timing." Put who chose the date, and what happens if it passes, only in its "detail". Write a real and a movable detail in the same tone and length.
- NEVER GIVE THE ANSWER AWAY before the choice. Do not say or hint in the title, decision, tension, briefing, any evidence summary, or any option's title, summary or tradeoff that a date can move or that waiting is safe. State facts in the detail and let the player draw the conclusion. Explain it afterwards, in "coaching".
- LET EACH "tradeoff" SAY WHAT THE OPTION GIVES AND WHAT IT GIVES UP, in the same calm tone for all three. It must never tell the player which option is right or wrong. Do not write "misses the poster date" or "saves the $11 million contract": the first says the date does not matter and the second says it does. Keep amounts that appear in "The date" out of every option.

## Money that can run out
- Price options so spending has consequences. Buying the most expensive option at every stage must run out before the end; a careful player who follows the evidence must be able to finish with a little left.
- Divide the envelope by the number of stages to get one share. ${share}. Price the most expensive option in each question at about 1.3 to 1.8 shares, the favored option at 1 share or less on average, and the cheapest at 0.2 to 0.7 of a share. Expensive must not mean better.

## Executives who remember
Five executives sit through the whole scenario and bring up earlier choices. The game writes their reactions to each decision; you write what they remember.
- "marks" on each option records what choosing it builds (1) or weakens (-1), using any of these themes: ownership, controls, staffTrust, evidence, groundwork. Mark only what the option plainly does. Every theme you use in a memory needs earlier options that build it and earlier options that weaken it.
- "memory" on every stage after the first names one theme and gives two lines spoken by the executive who cares about it: ownership is the CEO, evidence is the CFO, controls is the CISO, staffTrust is the CHRO, groundwork is the CIO. "strength" is said when the player's record on that theme is good, "gap" when it is poor. Use a different theme at each stage where you can.
- Several earlier choices can lead to the same line, so speak about a pattern and never about one specific choice. One or two short sentences, in the voice of a person, without telling the player what to choose now.

## Output format
Output ONLY the JSON object — no markdown code fences, no commentary before or after.

${BLUEPRINT_SCHEMA}

## A complete, valid example to imitate
It is shorter than yours must be: follow the stage and question counts above, and write your own content for the situation above.
${JSON.stringify(SCENARIO_BLUEPRINT_EXAMPLE, null, 2)}

## Check before you answer
1. List the favored options: do their positions, kinds and prices all vary?
2. For each question, subtract the net worth of each other option from the favored one. Is every gap between 10 and 20? Does each other option end at least 4 better on both metrics in its "bestAt"? If not, change the numbers.
3. For each dated question, does the net worth of the fast and groundwork options match "real" or "movable"?
4. Do the most expensive options add up to more than the envelope, and the favored ones to less?
5. Read each question as a player who has not opened the evidence. Can you tell from any option which dates could move? If so, rewrite it.
6. Do scoringWeights total exactly 100?

Now output the JSON object for the situation described above.`;
}

/** Sends the quality check back to the assistant that wrote the scenario. */
export function buildBlueprintFixPrompt(warnings: string[]): string {
  return `I imported the scenario and the app found these problems:
${warnings.map((warning) => `- ${warning}`).join("\n")}

Fix every one without breaking the rules in my first message. The format below is the current one. If it differs from the one in my first message, follow this one.

${BLUEPRINT_SCHEMA}

What the newer fields mean:
- "deadline": "real" if somebody outside the organization set the date and something is lost when it passes, "movable" if it was chosen for convenience, "none" if there is no date. A dated question needs an evidence item with "title" exactly "The date" and "summary" exactly "What the team has been told about timing." Say who set the date only in its "detail".
- "evidenceFavors": the number of the option the evidence supports, counting from 1.
- "bestAt": two metrics where this option ends at least 4 better than the option the evidence favors, delayed effects included. For the favored option, its two strongest. The favored option should lead each of the others by 10 to 20 in total, not more.
- "marks": what choosing the option builds (1) or weakens (-1), for the executives to remember later.
- "memory": on every stage after the first, one theme and two short lines an executive says. "strength" is for a good record on that theme and "gap" for a poor one.
- "tags": exactly one option in each question has "speed" and exactly one has "foundation".

Then output the complete corrected JSON object again, with nothing before or after it.`;
}
