import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  addDecisionChoice,
  addScenarioStage,
  buildBuiltInQuestionLibrary,
  cloneQuestion,
  cloneScenarioDesign,
  createBlankQuestion,
  createBlankScenarioDesign,
  createNextScenarioVersion,
  createNextQuestionVersion,
  createScenarioDesign,
  deactivateScenarioDesign,
  duplicateScenarioStage,
  materializeScenarioDesign,
  MAX_SCENARIO_STAGES,
  moveScenarioStage,
  publishQuestion,
  publishScenarioDesign,
  questionRevisionKey,
  reactivateScenarioDesign,
  remapRoundIds,
  removeDecisionChoice,
  removeScenarioStage,
  scenarioStageId,
  selectLibraryStages,
  selectReusableQuestions,
  selectUnusedQuestions,
  uniqueQuestionId,
  validateQuestion,
  validateScenarioDesign,
  type ReusableQuestion,
  type QuestionRevision,
  type ScenarioDesign,
} from "./scenario-designer";
import { assessScenarioQuality } from "./scenario-quality";
import { assessScenarioRules } from "./scenario-rules";
import {
  DEFAULT_BLUEPRINT_STAGES,
  MIN_BLUEPRINT_STAGES,
  buildScenarioBlueprintPrompt,
  buildBlueprintFixPrompt,
  importScenarioBlueprint,
} from "./scenario-blueprint";
import {
  getScenarioThresholdGuidance,
  resolveScoringWeights,
  type GameMetrics,
  type ScoringWeights,
  type ThresholdGuidance,
} from "./engine";
import { BLANK_BASE_SCENARIO_ID } from "./scenario";
import type {
  EvidenceItem,
  MetricEffect,
  MetricKey,
  PlayableScenario,
  ScenarioRound,
} from "./scenario";
import StatusNotice from "./StatusNotice";

const STEPS = [
  "Purpose and placement",
  "Situation and tension",
  "Evidence",
  "Decision choices",
  "Consequences",
  "Coaching and application",
  "Validate and publish",
];

const METRICS: Array<{ key: MetricKey; label: string }> = [
  { key: "valueOutlook", label: "Value outlook" },
  { key: "deliveryMomentum", label: "Delivery momentum" },
  { key: "workforceTrust", label: "Workforce trust" },
  { key: "riskExposure", label: "Risk exposure" },
  { key: "governanceMaturity", label: "Governance maturity" },
  { key: "technicalResilience", label: "Technical resilience" },
  { key: "leadershipAlignment", label: "Leadership alignment" },
  { key: "transformationDebt", label: "Transformation debt" },
];

const INVERTED_METRICS: MetricKey[] = ["riskExposure", "transformationDebt"];

function metricLabel(metric: MetricKey): string {
  return METRICS.find((entry) => entry.key === metric)?.label ?? metric;
}

function formatDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : `${delta}`;
}

function effectTone(effect: MetricEffect): string {
  if (effect.delta === 0) return "effect-neutral";
  const helps = INVERTED_METRICS.includes(effect.metric)
    ? effect.delta < 0
    : effect.delta > 0;
  return helps ? "effect-positive" : "effect-negative";
}

interface ScenarioDesignerProps {
  baseScenario: PlayableScenario | null;
  baseScenarios: PlayableScenario[];
  customQuestions: QuestionRevision[];
  scenarioDesigns: ScenarioDesign[];
  selectedDesignId: string | null;
  onClose: () => void;
  onDeleteQuestion: (question: QuestionRevision) => Promise<void>;
  onDeleteScenario: (design: ScenarioDesign) => Promise<void>;
  onSaveQuestion: (question: QuestionRevision) => Promise<void>;
  onSaveScenario: (design: ScenarioDesign) => Promise<void>;
  onSelectScenario: (scenarioId: string) => void;
  onOpenHelp: () => void;
  onUnsavedChangesChange: (dirty: boolean) => void;
}

interface ScenarioUsage {
  id: string;
  title: string;
}

function now(): string {
  return new Date().toISOString();
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * Two imports of the same blueprint minutes apart produce identical questions,
 * so the timestamp is the only thing telling them apart — it is built from UTC
 * parts rather than a locale format so the same record always reads the same.
 * Questions inherited from a built-in pack carry the literal "built-in".
 */
function formatCreated(value: string): string {
  const created = new Date(value);
  if (Number.isNaN(created.getTime())) return value;
  const pad = (part: number) => String(part).padStart(2, "0");
  return (
    `${created.getUTCDate()} ${MONTHS[created.getUTCMonth()]} ` +
    `${created.getUTCFullYear()}, ${pad(created.getUTCHours())}:` +
    `${pad(created.getUTCMinutes())} UTC`
  );
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .trimStart()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/g, "");
}

function withQuestionId(
  draft: QuestionRevision,
  questionId: string,
): QuestionRevision {
  return {
    ...draft,
    questionId,
    round: remapRoundIds(draft.round, questionId, draft.version),
  };
}

function createBlankQuestionDraft(
  stageId: string,
  sequence: number,
  takenQuestionIds: Iterable<string>,
): QuestionRevision {
  return createBlankQuestion(
    stageId,
    sequence,
    uniqueQuestionId(`new-question-${Date.now()}`, takenQuestionIds),
    now(),
  );
}

/** Focus stays in the search box, so the browser will not follow the arrow keys. */
function useActiveOptionInView(activeIndex: number) {
  const listRef = useRef<HTMLUListElement>(null);
  const shownIndex = useRef(activeIndex);
  useEffect(() => {
    if (shownIndex.current === activeIndex) return;
    shownIndex.current = activeIndex;
    listRef.current?.children[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);
  return listRef;
}

export default function ScenarioDesigner(props: ScenarioDesignerProps) {
  const {
    baseScenario,
    baseScenarios,
    scenarioDesigns,
    onClose,
    onOpenHelp,
    onSelectScenario,
  } = props;
  const [pickerOpen, setPickerOpen] = useState(false);
  const [blankRequest, setBlankRequest] = useState(0);

  function selectScenario(scenarioId: string) {
    onSelectScenario(scenarioId);
    setPickerOpen(false);
  }

  // With no scenario open there is no workspace behind the dialog, so the
  // dialog itself has to carry the new-scenario and leave actions. A new
  // scenario is parented to the blank canvas, not to whatever is highlighted.
  function startBlankFrom() {
    onSelectScenario(BLANK_BASE_SCENARIO_ID);
    setBlankRequest((request) => request + 1);
    setPickerOpen(false);
  }

  const picker = (
    <ScenarioPickerDialog
      baseScenarios={baseScenarios}
      cancelLabel={baseScenario ? "Cancel" : "Back to Simulator"}
      onCancel={baseScenario ? () => setPickerOpen(false) : onClose}
      onSelect={selectScenario}
      onStartBlank={baseScenario ? undefined : startBlankFrom}
      scenarioDesigns={scenarioDesigns}
    />
  );

  if (!baseScenario) {
    return (
      <main className="designer-shell">
        <DesignerHeader
          eyebrow="Authoring workspace"
          onBack={onClose}
          onHelp={onOpenHelp}
          title="Scenario Designer"
        />
        <section className="designer-intro designer-intro-empty">
          <div>
            <p className="eyebrow">Safe by design</p>
            <h2>Build reusable decisions without surprise updates.</h2>
            <p>
              Choose a scenario to work on, or start a new blank one, to open the
              authoring workspace.
            </p>
          </div>
        </section>
        {picker}
      </main>
    );
  }

  return (
    <>
      <ScenarioWorkspace
        {...props}
        baseScenario={baseScenario}
        blankRequest={blankRequest}
        onChangeScenario={() => setPickerOpen(true)}
      />
      {pickerOpen ? picker : null}
    </>
  );
}

interface ScenarioWorkspaceProps extends ScenarioDesignerProps {
  baseScenario: PlayableScenario;
  blankRequest: number;
  onChangeScenario: () => void;
}

function ScenarioWorkspace({
  baseScenario,
  baseScenarios,
  blankRequest,
  customQuestions,
  scenarioDesigns,
  selectedDesignId,
  onChangeScenario,
  onClose,
  onDeleteQuestion,
  onDeleteScenario,
  onSaveQuestion,
  onSaveScenario,
  onOpenHelp,
  onSelectScenario,
  onUnsavedChangesChange,
}: ScenarioWorkspaceProps) {
  const scopedDesigns = useMemo(
    () =>
      scenarioDesigns.filter(
        (design) => design.baseScenarioId === baseScenario.id,
      ),
    [baseScenario.id, scenarioDesigns],
  );
  const builtIns = useMemo(
    () => buildBuiltInQuestionLibrary(baseScenario),
    [baseScenario],
  );
  const library = useMemo(
    () => [...customQuestions, ...builtIns],
    [builtIns, customQuestions],
  );
  const takenQuestionIds = useMemo(
    () => new Set(library.map((question) => question.questionId)),
    [library],
  );
  // Reuse reaches across every scenario, not just the one being authored, so
  // its pool is built from all built-in packs plus every custom question.
  const reuseLibrary = useMemo(() => {
    const byKey = new Map<string, QuestionRevision>();
    [
      ...customQuestions,
      ...baseScenarios.flatMap((scenario) =>
        buildBuiltInQuestionLibrary(scenario),
      ),
    ].forEach((question) => {
      const key = questionRevisionKey(question);
      if (!byKey.has(key)) byKey.set(key, question);
    });
    return [...byKey.values()];
  }, [baseScenarios, customQuestions]);
  const reuseSources = useMemo(
    () => [
      ...baseScenarios.map((scenario) => ({
        title: scenario.title,
        questionRefs: buildBuiltInQuestionLibrary(scenario).map((question) => ({
          questionId: question.questionId,
          version: question.version,
        })),
      })),
      ...scenarioDesigns.map((design) => ({
        title: design.title,
        questionRefs: design.questionRefs,
      })),
    ],
    [baseScenarios, scenarioDesigns],
  );
  const usageByQuestion = useMemo(() => {
    const usage = new Map<string, ScenarioUsage[]>();
    const addUsage = (key: string, scenario: ScenarioUsage) => {
      const current = usage.get(key) ?? [];
      if (!current.some((candidate) => candidate.id === scenario.id)) {
        usage.set(key, [...current, scenario]);
      }
    };

    builtIns.forEach((question) =>
      addUsage(questionRevisionKey(question), {
        id: baseScenario.id,
        title: baseScenario.title,
      }),
    );
    // Every design, not just those sharing this base scenario: a question can
    // be borrowed across scenarios, and this map gates deletion.
    scenarioDesigns.forEach((design) => {
      design.questionRefs.forEach((reference) =>
        addUsage(questionRevisionKey(reference), {
          id: design.scenarioId,
          title: design.title,
        }),
      );
    });

    return usage;
  }, [baseScenario.id, baseScenario.title, builtIns, scenarioDesigns]);
  const libraryStages = useMemo(
    () => selectLibraryStages(baseScenario, scopedDesigns),
    [baseScenario, scopedDesigns],
  );
  // Orphans are found across the whole custom library, since the stage-keyed
  // panel above can only show questions belonging to the open scenario.
  const unusedQuestions = useMemo(
    () =>
      selectUnusedQuestions(
        customQuestions,
        scenarioDesigns.flatMap((design) => design.questionRefs),
        libraryStages.map((stage) => stage.id),
      ),
    [customQuestions, libraryStages, scenarioDesigns],
  );
  const [draft, setDraft] = useState<QuestionRevision | null>(null);
  const [draftBaseline, setDraftBaseline] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [scenarioDraft, setScenarioDraft] = useState<ScenarioDesign | null>(
    null,
  );
  const [scenarioBaseline, setScenarioBaseline] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<QuestionRevision | null>(null);
  const [pendingScenarioDelete, setPendingScenarioDelete] =
    useState<ScenarioDesign | null>(null);
  const [detailQuestion, setDetailQuestion] =
    useState<QuestionRevision | null>(null);
  const [questionStageTarget, setQuestionStageTarget] =
    useState<string | null>(null);
  const [reuseStageId, setReuseStageId] = useState<string | null>(null);
  const [blankChoiceOpen, setBlankChoiceOpen] = useState(false);
  const [aiImportOpen, setAiImportOpen] = useState(false);
  const [status, setStatus] = useState("");
  const isBlankCanvas = baseScenario.id === BLANK_BASE_SCENARIO_ID;

  /**
   * How the open draft measures against the content bar the built-ins hold to
   * (ADR-0029). Derived rather than stored, so a scenario built by hand is held
   * to the same bar an AI import is — an authored scenario is not a different
   * kind of scenario, and a from-scratch draft is the one most likely to fall
   * short. Advisory: it never blocks saving or publishing.
   *
   * Stages with no resolvable question are dropped before assembling, because
   * an incomplete draft still has a posture and options worth judging, and the
   * publish gate already says which stages are empty.
   */
  const qualityWarnings = useMemo(() => {
    if (!scenarioDraft || !baseScenario) return [];
    const published = new Set(
      reuseLibrary
        .filter((question) => question.status === "published")
        .map((question) => questionRevisionKey(question)),
    );
    const filled = {
      ...scenarioDraft,
      stages: scenarioDraft.stages.filter((stage) =>
        scenarioDraft.questionRefs.some(
          (reference) =>
            reference.stageId === stage.id &&
            published.has(questionRevisionKey(reference)),
        ),
      ),
    };
    try {
      const scenario = materializeScenarioDesign(
        filled,
        baseScenario,
        reuseLibrary,
      );
      return [
        ...assessScenarioQuality(scenario),
        ...assessScenarioRules(scenario),
      ];
    } catch {
      return [];
    }
  }, [scenarioDraft, baseScenario, reuseLibrary]);


  const hasUnsavedChanges = draft
    ? draftBaseline === null || JSON.stringify(draft) !== draftBaseline
    : scenarioDraft
      ? scenarioBaseline === null ||
        JSON.stringify(scenarioDraft) !== scenarioBaseline
      : false;

  useEffect(() => {
    onUnsavedChangesChange(hasUnsavedChanges);
    return () => onUnsavedChangesChange(false);
  }, [hasUnsavedChanges, onUnsavedChangesChange]);

  useEffect(() => {
    if (blankRequest > 0) setBlankChoiceOpen(true);
  }, [blankRequest]);

  function confirmDiscardChanges() {
    return (
      !hasUnsavedChanges ||
      window.confirm(
        "You have unsaved changes. Leave this draft and discard them?",
      )
    );
  }

  function closeQuestionDraft() {
    if (!confirmDiscardChanges()) return;
    setDraft(null);
    setDraftBaseline(null);
    setQuestionStageTarget(null);
  }

  function closeScenarioDraft() {
    if (!confirmDiscardChanges()) return;
    setScenarioDraft(null);
    setScenarioBaseline(null);
  }

  function openQuestion(
    question: QuestionRevision,
    persisted = true,
  ) {
    const next = structuredClone(question);
    setDraft(next);
    setDraftBaseline(persisted ? JSON.stringify(next) : null);
    setStep(0);
    setScenarioDraft(null);
    setScenarioBaseline(null);
    setStatus("");
  }

  function openClone(question: QuestionRevision) {
    openQuestion(
      cloneQuestion(
        question,
        uniqueQuestionId(`${question.questionId}-copy`, takenQuestionIds),
        now(),
      ),
      false,
    );
  }

  function openNextVersion(question: QuestionRevision) {
    const revisions = library.filter(
      (candidate) => candidate.questionId === question.questionId,
    );
    const latest = revisions.reduce(
      (current, candidate) =>
        candidate.version > current.version ? candidate : current,
      question,
    );
    openQuestion(createNextQuestionVersion(latest, now()), false);
  }

  async function saveQuestion(publish: boolean) {
    if (!draft) return;
    try {
      const timestamp = now();
      const normalizedDraft = withQuestionId(
        draft,
        slug(draft.questionId).replace(/-+$/g, ""),
      );
      const next = publish
        ? publishQuestion(normalizedDraft, timestamp)
        : { ...structuredClone(normalizedDraft), updatedAt: timestamp };
      await onSaveQuestion(next);
      if (publish && questionStageTarget && scenarioDraft) {
        setScenarioDraft({
          ...scenarioDraft,
          questionRefs: [
            ...scenarioDraft.questionRefs,
            {
              questionId: next.questionId,
              version: next.version,
              stageId: questionStageTarget,
            },
          ],
          updatedAt: timestamp,
        });
      }
      setQuestionStageTarget(null);
      setDraft(null);
      setDraftBaseline(null);
      setStep(0);
      setStatus(
        publish
          ? `Published ${next.round.title} version ${next.version}.`
          : `Saved ${next.round.title} as a draft.`,
      );
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "The question could not be saved.",
      );
    }
  }

  function startScenario() {
    setScenarioDraft(
      createScenarioDesign(
        baseScenario,
        `scenario-${Date.now()}`,
        "My Custom Scenario",
        now(),
      ),
    );
    setScenarioBaseline(null);
    setDraft(null);
    setDraftBaseline(null);
    setStatus("");
  }

  function startBlankScenario() {
    setBlankChoiceOpen(false);
    setAiImportOpen(false);
    // Move the workspace onto the blank canvas so the draft's threshold
    // guidance and question library come from nothing, not from whichever
    // scenario happened to be open.
    onSelectScenario(BLANK_BASE_SCENARIO_ID);
    setScenarioDraft(
      createBlankScenarioDesign(
        `scenario-${Date.now()}`,
        "My Custom Scenario",
        now(),
      ),
    );
    setScenarioBaseline(null);
    setDraft(null);
    setDraftBaseline(null);
    setStatus("");
  }

  function openAiImport() {
    setBlankChoiceOpen(false);
    setAiImportOpen(true);
    onSelectScenario(BLANK_BASE_SCENARIO_ID);
    setScenarioDraft(null);
    setScenarioBaseline(null);
    setDraft(null);
    setDraftBaseline(null);
    setStatus("");
  }

  async function importAiScenario(raw: string): Promise<string[]> {
    const result = importScenarioBlueprint(raw, {
      id: `scenario-${Date.now()}`,
      baseScenario,
      timestamp: now(),
      existingQuestionIds: takenQuestionIds,
    });
    if (!result.ok) return result.errors;
    try {
      for (const question of result.questions) {
        await onSaveQuestion(question);
      }
      await onSaveScenario(result.design);
      setAiImportOpen(false);
      openScenarioDraft(result.design, false);
      setStatus(
        `Imported "${result.design.title}" as a draft with ${result.questions.length} questions. ${
          result.warnings.length === 0
            ? "It passed the quality check. Review and publish when ready."
            : `The quality check found ${result.warnings.length} ${result.warnings.length === 1 ? "thing" : "things"} to improve, listed below.`
        }`,
      );
      return [];
    } catch (error) {
      return [
        error instanceof Error
          ? error.message
          : "The imported scenario could not be saved.",
      ];
    }
  }

  function createQuestionForScenario(design: ScenarioDesign) {
    const seededId = uniqueQuestionId(
      `${slug(design.title) || "custom"}-question-${Date.now()}`,
      takenQuestionIds,
    );
    const stage = design.stages[0];
    openQuestion(
      createBlankQuestion(stage?.id ?? "stage-1", 1, seededId, now()),
      false,
    );
  }

  function createQuestionInStage(stageId: string, sequence: number) {
    const next = createBlankQuestionDraft(
      stageId,
      sequence,
      takenQuestionIds,
    );
    setDraft(next);
    setDraftBaseline(null);
    setStep(0);
    setQuestionStageTarget(stageId);
    setStatus("");
  }

  function toggleScenarioQuestion(
    question: QuestionRevision,
    stageId: string,
  ) {
    if (!scenarioDraft) return;
    const key = questionRevisionKey(question);
    const included = scenarioDraft.questionRefs.some(
      (reference) =>
        reference.stageId === stageId &&
        questionRevisionKey(reference) === key,
    );
    setScenarioDraft({
      ...scenarioDraft,
      questionRefs: included
        ? scenarioDraft.questionRefs.filter(
            (reference) =>
              reference.stageId !== stageId ||
              questionRevisionKey(reference) !== key,
          )
        : [
            ...scenarioDraft.questionRefs,
            {
              questionId: question.questionId,
              version: question.version,
              stageId,
            },
          ],
      updatedAt: now(),
    });
  }

  function uniqueStageId(design: ScenarioDesign, seed: string): string {
    const base = slug(seed) || "stage";
    let candidate = base;
    let suffix = 2;
    while (design.stages.some((stage) => stage.id === candidate)) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }
    return candidate;
  }

  function addStage() {
    if (!scenarioDraft) return;
    try {
      setScenarioDraft(
        addScenarioStage(
          scenarioDraft,
          {
            id: uniqueStageId(
              scenarioDraft,
              scenarioStageId(
                scenarioDraft.id,
                scenarioDraft.stages.length + 1,
              ),
            ),
            title: "New decision stage",
          },
          now(),
        ),
      );
      setStatus("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The stage could not be added.");
    }
  }

  function duplicateStage(stageId: string) {
    if (!scenarioDraft) return;
    const source = scenarioDraft.stages.find((stage) => stage.id === stageId);
    if (!source) return;
    try {
      setScenarioDraft(
        duplicateScenarioStage(
          scenarioDraft,
          stageId,
          {
            id: uniqueStageId(scenarioDraft, `${stageId}-copy`),
            title: `${source.title} copy`,
          },
          now(),
        ),
      );
      setStatus("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The stage could not be duplicated.");
    }
  }

  function removeStage(stageId: string) {
    if (!scenarioDraft) return;
    try {
      setScenarioDraft(removeScenarioStage(scenarioDraft, stageId, now()));
      setStatus("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The stage could not be removed.");
    }
  }

  async function saveScenario(publish: boolean) {
    if (!scenarioDraft) return;
    try {
      const timestamp = now();
      const normalized = {
        ...scenarioDraft,
        constraints: (scenarioDraft.constraints ?? [])
          .map((constraint) => constraint.trim())
          .filter(Boolean),
      };
      const next = publish
        ? publishScenarioDesign(normalized, timestamp)
        : { ...structuredClone(normalized), updatedAt: timestamp };
      await onSaveScenario(next);
      setScenarioDraft(null);
      setScenarioBaseline(null);
      setStatus(
        publish
          ? `Published ${next.title} version ${next.version}.`
          : `Saved ${next.title} version ${next.version} as a draft.`,
      );
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "The scenario could not be saved.",
      );
    }
  }

  function openScenarioDraft(
    design: ScenarioDesign,
    persisted = true,
  ) {
    const next = {
      ...structuredClone(design),
      mandate: design.mandate ?? baseScenario.mandate,
      constraints: design.constraints ?? [...baseScenario.constraints],
      startingCapital: design.startingCapital ?? baseScenario.startingCapital,
      stages: design.stages ?? structuredClone(baseScenario.stages),
      scoringWeights: resolveScoringWeights(
        design.scoringWeights ?? baseScenario.scoringWeights,
      ),
      startingMetrics: {
        ...(design.startingMetrics ?? baseScenario.startingMetrics),
      },
      thresholdGuidance:
        design.thresholdGuidance ??
        getScenarioThresholdGuidance(baseScenario),
    };
    setScenarioDraft(next);
    setScenarioBaseline(persisted ? JSON.stringify(next) : null);
    setStatus("");
  }

  function updateScoringWeight(
    key: keyof ScoringWeights,
    value: number,
  ) {
    if (!scenarioDraft) return;
    const scoringWeights = resolveScoringWeights(
      scenarioDraft.scoringWeights ?? baseScenario.scoringWeights,
    );
    setScenarioDraft({
      ...scenarioDraft,
      scoringWeights: {
        ...scoringWeights,
        [key]: value,
      },
      updatedAt: now(),
    });
  }

  function updateStartingMetric(key: keyof GameMetrics, value: number) {
    if (!scenarioDraft) return;
    setScenarioDraft({
      ...scenarioDraft,
      startingMetrics: {
        ...(scenarioDraft.startingMetrics ?? baseScenario.startingMetrics),
        [key]: value,
      },
      updatedAt: now(),
    });
  }

  function updateThresholdGuidance(
    key: keyof ThresholdGuidance,
    bound: "min" | "max",
    value: number,
  ) {
    if (!scenarioDraft) return;
    const guidance =
      scenarioDraft.thresholdGuidance ??
      getScenarioThresholdGuidance(baseScenario);
    setScenarioDraft({
      ...scenarioDraft,
      thresholdGuidance: {
        ...guidance,
        [key]: {
          ...guidance[key],
          [bound]: value,
        },
      },
      updatedAt: now(),
    });
  }

  function openScenarioClone(design: ScenarioDesign) {
    openScenarioDraft(
      cloneScenarioDesign(
        design,
        `scenario-${Date.now()}`,
        `${design.title} Copy`,
        now(),
      ),
      false,
    );
  }

  function openNextScenarioVersion(design: ScenarioDesign) {
    openScenarioDraft(
      createNextScenarioVersion(
        design,
        `${design.scenarioId}-v${design.version + 1}-${Date.now()}`,
        now(),
      ),
      false,
    );
  }

  async function changeScenarioAvailability(
    design: ScenarioDesign,
    active: boolean,
  ) {
    try {
      const next = active
        ? reactivateScenarioDesign(design, now())
        : deactivateScenarioDesign(design, now());
      await onSaveScenario(next);
      setStatus(
        active
          ? `Reactivated ${next.title}.`
          : `${next.title} is now inactive and hidden from the launcher.`,
      );
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "The scenario availability could not be changed.",
      );
    }
  }

  async function deleteScenario() {
    if (!pendingScenarioDelete) return;
    try {
      await onDeleteScenario(pendingScenarioDelete);
      setStatus(
        pendingScenarioDelete.status === "draft"
          ? `Deleted draft ${pendingScenarioDelete.title}.`
          : `Permanently deleted ${pendingScenarioDelete.title}.`,
      );
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "The scenario could not be deleted.",
      );
    } finally {
      setPendingScenarioDelete(null);
    }
  }

  async function deleteQuestion() {
    if (!pendingDelete) return;
    const usage =
      usageByQuestion.get(questionRevisionKey(pendingDelete)) ?? [];
    if (pendingDelete.origin !== "custom" || usage.length > 0) {
      setPendingDelete(null);
      setStatus("Only unused custom questions can be deleted.");
      return;
    }
    try {
      await onDeleteQuestion(pendingDelete);
      setStatus(
        `Deleted ${pendingDelete.round.title} version ${pendingDelete.version}.`,
      );
      setPendingDelete(null);
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "The question could not be deleted.",
      );
      setPendingDelete(null);
    }
  }

  if (draft) {
    const lockedStageLabel =
      questionStageTarget && scenarioDraft
        ? scenarioDraft.stages.find((stage) => stage.id === questionStageTarget)
            ?.title ?? null
        : null;
    return (
      <QuestionWizard
        baseScenario={baseScenario}
        draft={draft}
        lockedStageLabel={lockedStageLabel}
        onBack={() => setStep((current) => Math.max(0, current - 1))}
        onCancel={closeQuestionDraft}
        onChange={setDraft}
        onDismissStatus={() => setStatus("")}
        onNext={() =>
          setStep((current) => Math.min(STEPS.length - 1, current + 1))
        }
        onOpenHelp={onOpenHelp}
        onPublish={() => void saveQuestion(true)}
        onSaveDraft={() => void saveQuestion(false)}
        status={status}
        step={step}
      />
    );
  }

  if (aiImportOpen) {
    return (
      <AiScenarioImport
        onCancel={() => setAiImportOpen(false)}
        onImport={importAiScenario}
        onOpenHelp={onOpenHelp}
      />
    );
  }

  if (scenarioDraft) {
    const published = library.filter(
      (question) => question.status === "published",
    );
    // Every revision a stage could be pinning, including ones reused from
    // another scenario and therefore absent from this workspace's library.
    const pinnableByKey = new Map(
      reuseLibrary
        .filter((question) => question.status === "published")
        .map((question) => [questionRevisionKey(question), question]),
    );
    const scoringWeights = resolveScoringWeights(
      scenarioDraft.scoringWeights ?? baseScenario.scoringWeights,
    );
    const scoringTotal = METRICS.reduce(
      (sum, metric) => sum + (scoringWeights[metric.key] ?? 0),
      0,
    );
    const scoringWeightsValid = Math.abs(scoringTotal - 100) < 0.001;
    const startingMetrics =
      scenarioDraft.startingMetrics ?? baseScenario.startingMetrics;
    // A posture that is the same number eight times describes no organization,
    // which is what the quality panel says at more length.
    const postureIsFlat =
      new Set(METRICS.map((metric) => startingMetrics[metric.key])).size === 1;
    // Publishing already rejects an incomplete design; surfacing the same
    // errors up front means the author sees the gate before clicking it.
    const publishErrors = validateScenarioDesign(scenarioDraft);
    return (
      <main className="designer-shell">
        <DesignerHeader
          backLabel="Back to Scenario Designer"
          eyebrow="Scenario builder"
          onBack={closeScenarioDraft}
          onHelp={onOpenHelp}
          title="Assemble a question pool"
        />
        <div className="scenario-builder-grid">
          <section className="designer-panel">
            <label className="designer-field">
              <span>Scenario name</span>
              <input
                onChange={(event) =>
                  setScenarioDraft({
                    ...scenarioDraft,
                    title: event.target.value,
                  })
                }
                value={scenarioDraft.title}
              />
            </label>
            <label className="designer-field">
              <span>Scenario summary</span>
              <textarea
                onChange={(event) =>
                  setScenarioDraft({
                    ...scenarioDraft,
                    summary: event.target.value,
                  })
                }
                rows={4}
                value={scenarioDraft.summary}
              />
            </label>
            <label className="designer-field">
              <span>Industry</span>
              <input
                onChange={(event) =>
                  setScenarioDraft({
                    ...scenarioDraft,
                    industry: event.target.value,
                  })
                }
                value={scenarioDraft.industry ?? baseScenario.industry}
              />
            </label>
            <label className="designer-field">
              <span>Executive mandate</span>
              <textarea
                onChange={(event) =>
                  setScenarioDraft({
                    ...scenarioDraft,
                    mandate: event.target.value,
                  })
                }
                rows={3}
                value={scenarioDraft.mandate ?? baseScenario.mandate}
              />
            </label>
            <label className="designer-field">
              <span>Known constraints (one per line)</span>
              <textarea
                onChange={(event) =>
                  setScenarioDraft({
                    ...scenarioDraft,
                    constraints: event.target.value.split("\n"),
                  })
                }
                rows={4}
                value={(
                  scenarioDraft.constraints ?? baseScenario.constraints
                ).join("\n")}
              />
            </label>
            <label className="designer-field">
              <span>Investment envelope (USD)</span>
              <input
                min={0}
                onChange={(event) =>
                  setScenarioDraft({
                    ...scenarioDraft,
                    startingCapital: Number(event.target.value),
                  })
                }
                step={1_000_000}
                type="number"
                value={
                  scenarioDraft.startingCapital ?? baseScenario.startingCapital
                }
              />
            </label>
            <section className="scenario-threshold-guidance">
              <div>
                <p className="eyebrow">Run setup guidance</p>
                <h3>Recommended success thresholds</h3>
                <p>
                  Recommendations guide run setup without blocking an
                  intentional choice outside the suggested range.
                </p>
              </div>
              <div className="scenario-threshold-grid">
                {(
                  [
                    ["successThreshold", "Success"],
                    ["riskLimit", "Risk limit"],
                    ["workforceFloor", "Workforce floor"],
                    ["debtLimit", "Debt limit"],
                  ] as const
                ).map(([key, label]) => {
                  const guidance =
                    scenarioDraft.thresholdGuidance ??
                    getScenarioThresholdGuidance(baseScenario);
                  return (
                    <fieldset key={key}>
                      <legend>{label}</legend>
                      <label>
                        <span>Minimum</span>
                        <input
                          aria-label={`Recommended ${label.toLowerCase()} minimum`}
                          max={100}
                          min={0}
                          onChange={(event) =>
                            updateThresholdGuidance(
                              key,
                              "min",
                              Number(event.target.value),
                            )
                          }
                          type="number"
                          value={guidance[key].min}
                        />
                      </label>
                      <label>
                        <span>Maximum</span>
                        <input
                          aria-label={`Recommended ${label.toLowerCase()} maximum`}
                          max={100}
                          min={0}
                          onChange={(event) =>
                            updateThresholdGuidance(
                              key,
                              "max",
                              Number(event.target.value),
                            )
                          }
                          type="number"
                          value={guidance[key].max}
                        />
                      </label>
                    </fieldset>
                  );
                })}
              </div>
            </section>
            <details className="scenario-scoring-settings">
              <summary>Advanced scoring settings</summary>
              <div className="scenario-scoring-settings__body">
                <div>
                  <p className="eyebrow">Starting position</p>
                  <h3>Say where this organization already stands</h3>
                  <p>
                    Each metric starts somewhere between 0 and 100, before the
                    first decision. This is scored, not scenery: the simulation
                    scales what a decision costs by the foundation already
                    built, so a company with mature governance and no delivery
                    speed faces a different choice than one with the reverse.
                    Give it two or three real strengths and two or three real
                    weaknesses rather than the same number eight times.
                  </p>
                </div>
                <div className="scenario-scoring-inputs">
                  {METRICS.map((metric) => (
                    <label key={`start-${metric.key}`}>
                      <span>
                        {metric.label} start
                        {INVERTED_METRICS.includes(metric.key)
                          ? " (lower is better)"
                          : ""}
                      </span>
                      <input
                        aria-label={`${metric.label} start`}
                        max={100}
                        min={0}
                        onChange={(event) =>
                          updateStartingMetric(
                            metric.key,
                            Number(event.target.value),
                          )
                        }
                        step={1}
                        type="number"
                        value={startingMetrics[metric.key]}
                      />
                    </label>
                  ))}
                </div>
                {postureIsFlat ? (
                  <p className="scoring-total scoring-total--invalid">
                    <span className="scoring-total-warning" role="alert">
                      Every metric starts at the same value, so nothing about
                      this organization changes which decisions pay.
                    </span>
                  </p>
                ) : null}
                <div>
                  <p className="eyebrow">Overall score weighting</p>
                  <h3>Choose what the score emphasizes</h3>
                  <p>
                    Each of the eight metrics has its own weight. The default
                    gives every metric 12.5% for equal influence. Risk exposure
                    and transformation debt count inverted, so lower values earn
                    their weight. Custom weights apply only to this scenario and
                    must total 100%.
                  </p>
                </div>
                <div className="scenario-scoring-inputs">
                  {METRICS.map((metric) => (
                    <label key={metric.key}>
                      <span>
                        {metric.label} weight
                        {INVERTED_METRICS.includes(metric.key)
                          ? " (lower is better)"
                          : ""}
                      </span>
                      <input
                        aria-label={`${metric.label} weight`}
                        max={100}
                        min={0}
                        onChange={(event) =>
                          updateScoringWeight(
                            metric.key,
                            Number(event.target.value),
                          )
                        }
                        step={0.5}
                        type="number"
                        value={scoringWeights[metric.key] ?? 0}
                      />
                    </label>
                  ))}
                </div>
                <p
                  className={
                    scoringWeightsValid
                      ? "scoring-total"
                      : "scoring-total scoring-total--invalid"
                  }
                >
                  Total weight: {Number(scoringTotal.toFixed(2))}%
                  {scoringWeightsValid ? null : (
                    <span className="scoring-total-warning" role="alert">
                      Adjust the weights to total 100% before publishing.
                    </span>
                  )}
                </p>
              </div>
            </details>
            <p className="designer-help">
              Select one or more published questions in every stage. A run draws
              one question from each selected stage pool.
            </p>
            <p className="version-contract">
              Version {scenarioDraft.version} draft. Save it privately while
              working, then publish it when it is ready to appear in the
              simulator.
            </p>
            {scenarioDesigns.some(
              (design) => design.id === scenarioDraft.id,
            ) ? (
              <p className="version-contract">
                Pinned question versions remain unchanged until you save this
                configuration.
              </p>
            ) : null}
            <div className="stage-builder-heading">
              <div>
                <h3>Ordered decision stages</h3>
                <p>
                  Runs move through these stages from top to bottom. One question
                  is drawn from each stage pool.
                </p>
              </div>
              <button
                className="secondary-button"
                disabled={scenarioDraft.stages.length >= MAX_SCENARIO_STAGES}
                onClick={addStage}
                type="button"
              >
                Add Stage
              </button>
            </div>
            <div className="stage-pools">
              {scenarioDraft.stages.map((stage, stageIndex) => {
                const references = scenarioDraft.questionRefs.filter(
                  (reference) => reference.stageId === stage.id,
                );
                // Resolved against the reuse pool, not just this base
                // scenario's library: a stage can pin a question borrowed from
                // any other scenario.
                const selectedQuestions = references
                  .map((reference) =>
                    pinnableByKey.get(questionRevisionKey(reference)),
                  )
                  .filter(
                    (question): question is QuestionRevision =>
                      Boolean(question),
                  );

                return (
                  <fieldset className="stage-pool stage-editor" key={stage.id}>
                    <legend>Stage {stageIndex + 1}</legend>
                    <div className="stage-editor-heading">
                      <label className="designer-field">
                        <span>Stage {stageIndex + 1} title</span>
                        <input
                          aria-label={`Stage ${stageIndex + 1} title`}
                          onChange={(event) =>
                            setScenarioDraft({
                              ...scenarioDraft,
                              stages: scenarioDraft.stages.map((candidate) =>
                                candidate.id === stage.id
                                  ? { ...candidate, title: event.target.value }
                                  : candidate,
                              ),
                              updatedAt: now(),
                            })
                          }
                          value={stage.title}
                        />
                      </label>
                      <div className="stage-editor-actions">
                        <button
                          aria-label={`Move stage ${stageIndex + 1} up`}
                          className="text-button"
                          disabled={stageIndex === 0}
                          onClick={() =>
                            setScenarioDraft(
                              moveScenarioStage(
                                scenarioDraft,
                                stage.id,
                                "up",
                                now(),
                              ),
                            )
                          }
                          type="button"
                        >
                          Move Up
                        </button>
                        <button
                          aria-label={`Move stage ${stageIndex + 1} down`}
                          className="text-button"
                          disabled={
                            stageIndex === scenarioDraft.stages.length - 1
                          }
                          onClick={() =>
                            setScenarioDraft(
                              moveScenarioStage(
                                scenarioDraft,
                                stage.id,
                                "down",
                                now(),
                              ),
                            )
                          }
                          type="button"
                        >
                          Move Down
                        </button>
                        <button
                          aria-label={`Duplicate stage ${stageIndex + 1}`}
                          className="text-button"
                          disabled={
                            scenarioDraft.stages.length >= MAX_SCENARIO_STAGES
                          }
                          onClick={() => duplicateStage(stage.id)}
                          type="button"
                        >
                          Duplicate
                        </button>
                        <button
                          aria-label={`Delete stage ${stageIndex + 1}`}
                          className="text-button danger"
                          disabled={scenarioDraft.stages.length <= 2}
                          onClick={() => removeStage(stage.id)}
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <div className="stage-question-add">
                      <label className="designer-field">
                        <span>Add a question to this stage</span>
                        <select
                          aria-label={`Add question to stage ${stageIndex + 1}`}
                          onChange={(event) => {
                            const question = published.find(
                              (candidate) =>
                                questionRevisionKey(candidate) ===
                                event.target.value,
                            );
                            if (question) {
                              toggleScenarioQuestion(question, stage.id);
                            }
                            event.target.value = "";
                          }}
                          value=""
                        >
                          <option value="">
                            Choose from this stage's questions
                          </option>
                          {published
                            .filter(
                              (question) =>
                                question.stageId === stage.id &&
                                !references.some(
                                  (reference) =>
                                    questionRevisionKey(reference) ===
                                    questionRevisionKey(question),
                                ),
                            )
                            .map((question) => (
                              <option
                                key={questionRevisionKey(question)}
                                value={questionRevisionKey(question)}
                              >
                                {question.round.title} (v{question.version})
                              </option>
                            ))}
                        </select>
                      </label>
                      <button
                        aria-label={`Create question for stage ${stageIndex + 1}`}
                        className="secondary-button"
                        onClick={() =>
                          createQuestionInStage(stage.id, stageIndex + 1)
                        }
                        type="button"
                      >
                        Create Question
                      </button>
                      <button
                        aria-label={`Reuse a question in stage ${stageIndex + 1}`}
                        className="secondary-button"
                        onClick={() => setReuseStageId(stage.id)}
                        type="button"
                      >
                        Reuse from Library
                      </button>
                    </div>
                    <div className="stage-question-list">
                      {selectedQuestions.length === 0 ? (
                        <p className="empty-state">
                          Add at least one question to make this stage playable.
                        </p>
                      ) : (
                        selectedQuestions.map((question) => (
                          <div
                            className="stage-question"
                            key={`${stage.id}-${questionRevisionKey(question)}`}
                          >
                            <span>
                              <strong>{question.round.title}</strong>
                              <small>Version {question.version}</small>
                            </span>
                            <button
                              aria-label={`Remove ${question.round.title} from stage ${stageIndex + 1}`}
                              className="text-button"
                              onClick={() =>
                                toggleScenarioQuestion(question, stage.id)
                              }
                              type="button"
                            >
                              Remove
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </fieldset>
                );
              })}
            </div>
            {status ? (
              <StatusNotice message={status} onDismiss={() => setStatus("")} />
            ) : null}
            {qualityWarnings.length > 0 ? (
              <section
                aria-label="Quality check"
                className="validation-summary"
                role="region"
              >
                <span className="validation-score">
                  {qualityWarnings.length}{" "}
                  {qualityWarnings.length === 1 ? "thing" : "things"} keep this
                  scenario below the built-in ones. None of them stops you
                  saving or publishing it.
                </span>
                <ul>
                  {qualityWarnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
                <CopyFixes warnings={qualityWarnings} />
              </section>
            ) : null}
            {publishErrors.length > 0 ? (
              <div className="validation-summary" role="status">
                <span className="validation-score">
                  {publishErrors.length}{" "}
                  {publishErrors.length === 1 ? "item" : "items"} left before
                  this scenario can be published
                </span>
                <ul>
                  {publishErrors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="wizard-actions">
              <button
                className="secondary-button"
                onClick={closeScenarioDraft}
                type="button"
              >
                Cancel
              </button>
              <button
                className="secondary-button"
                onClick={() => void saveScenario(false)}
                type="button"
              >
                Save Draft
              </button>
              <button
                className="primary-button"
                disabled={publishErrors.length > 0}
                onClick={() => void saveScenario(true)}
                type="button"
              >
                Publish Scenario
              </button>
            </div>
          </section>
        </div>
        {reuseStageId ? (
          <ReuseQuestionDialog
            onCancel={() => setReuseStageId(null)}
            onSelect={(question) => {
              toggleScenarioQuestion(question, reuseStageId);
              setReuseStageId(null);
            }}
            options={selectReusableQuestions(
              reuseLibrary,
              reuseSources,
              scenarioDraft.questionRefs
                .filter((reference) => reference.stageId === reuseStageId)
                .map((reference) => questionRevisionKey(reference)),
            )}
            stageTitle={
              scenarioDraft.stages.find((stage) => stage.id === reuseStageId)
                ?.title ?? ""
            }
          />
        ) : null}
      </main>
    );
  }

  return (
    <main className="designer-shell">
      <DesignerHeader
        eyebrow="Authoring workspace"
        onBack={onClose}
        onHelp={onOpenHelp}
        title="Scenario Designer"
      />

      <section className="designer-intro">
        <div>
          <p className="eyebrow">Safe by design</p>
          <h2>Build reusable decisions without surprise updates.</h2>
          <p>
            Published questions are immutable. Clone to customize safely, or
            create a new version and explicitly upgrade scenarios when ready.
          </p>
        </div>
        <div className="designer-intro-actions">
          <button
            className="secondary-button"
            onClick={onChangeScenario}
            type="button"
          >
            Select Scenario
          </button>
          <button
            className="primary-button"
            onClick={() => setBlankChoiceOpen(true)}
            type="button"
          >
            New Scenario
          </button>
        </div>
      </section>

      <div className="designer-dashboard">
        <section className="designer-panel">
          <div className="section-heading compact">
            <span>Library</span>
            <h2>Question library</h2>
          </div>
          <div className="library-stages">
            {libraryStages.map((stage, stageIndex) => {
              const stageQuestions = library.filter(
                (question) => question.stageId === stage.id,
              );
              const stageNumber = stageIndex + 1;
              const headingId = `library-stage-${stageNumber}`;
              // Stages borrowed from a design need their source named: several
              // designs can share one stageless base and reuse stage titles.
              const label = stage.scenarioTitle
                ? `${stage.title} · ${stage.scenarioTitle}`
                : stage.title;

              return (
                <section
                  aria-label={`Stage ${stageNumber}: ${label}`}
                  className="library-stage"
                  key={stage.id}
                >
                  <header className="library-stage-heading">
                    <span>Stage {stageNumber}</span>
                    <div>
                      <h3 id={headingId}>{stage.title}</h3>
                      <p>
                        {stageQuestions.length}{" "}
                        {stageQuestions.length === 1 ? "question" : "questions"}
                        {stage.scenarioTitle ? ` · ${stage.scenarioTitle}` : ""}
                      </p>
                    </div>
                  </header>
                  <div className="library-list">
                    {stageQuestions.map((question) => {
                      const usage =
                        usageByQuestion.get(questionRevisionKey(question)) ?? [];

                      return (
                        <article
                          className="library-row"
                          key={questionRevisionKey(question)}
                        >
                          <div className="library-row-main">
                            <h4>{question.round.title}</h4>
                            <div className="library-row-meta">
                              <span className={`status-chip ${question.status}`}>
                                {question.status}
                              </span>
                              <small>Version {question.version}</small>
                              {/* Belonging to one scenario is the norm and
                                  says nothing; only sharing — or nothing at
                                  all using it — is worth a chip. */}
                              {usage.length === 1 ? null : (
                                <QuestionUsageIndicator
                                  question={question}
                                  scenarios={usage}
                                />
                              )}
                            </div>
                          </div>
                          <div className="library-actions">
                            {question.origin === "built-in" ? (
                              <button
                                aria-label={`View details for ${question.round.title}`}
                                className="text-button"
                                onClick={() => setDetailQuestion(question)}
                                type="button"
                              >
                                View Details
                              </button>
                            ) : (
                              <>
                                {question.status === "draft" ? (
                                  <button
                                    className="text-button"
                                    onClick={() => openQuestion(question)}
                                    type="button"
                                  >
                                    Edit Draft
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      aria-label={`Clone ${question.round.title}`}
                                      className="text-button"
                                      onClick={() => openClone(question)}
                                      type="button"
                                    >
                                      Clone
                                    </button>
                                    <button
                                      aria-label={`Create new version of ${question.round.title}`}
                                      className="text-button"
                                      onClick={() => openNextVersion(question)}
                                      type="button"
                                    >
                                      New Version
                                    </button>
                                  </>
                                )}
                                {usage.length === 0 ? (
                                  <button
                                    aria-label={`Delete ${question.round.title} version ${question.version}`}
                                    className="text-button danger"
                                    onClick={() => setPendingDelete(question)}
                                    type="button"
                                  >
                                    Delete
                                  </button>
                                ) : null}
                              </>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
            {unusedQuestions.length > 0 ? (
              <section
                aria-label="Questions no scenario uses"
                className="library-stage"
              >
                <header className="library-stage-heading">
                  <span>Unused</span>
                  <div>
                    <h3>Questions no scenario uses</h3>
                    <p>
                      {unusedQuestions.length}{" "}
                      {unusedQuestions.length === 1 ? "question" : "questions"} ·
                      left behind by a deleted or re-imported scenario, and
                      reusable or safe to delete
                    </p>
                  </div>
                </header>
                <div className="library-list">
                  {unusedQuestions.map((question) => (
                    <article
                      className="library-row"
                      key={questionRevisionKey(question)}
                    >
                      <div className="library-row-main">
                        <h4>{question.round.title}</h4>
                        <div className="library-row-meta">
                          <span className={`status-chip ${question.status}`}>
                            {question.status}
                          </span>
                          <small>Version {question.version}</small>
                          {/* Identical duplicates are only told apart by date. */}
                          <small>Created {formatCreated(question.createdAt)}</small>
                        </div>
                      </div>
                      <div className="library-actions">
                        <button
                          aria-label={`View details for ${question.round.title} created ${formatCreated(question.createdAt)}`}
                          className="text-button"
                          onClick={() => setDetailQuestion(question)}
                          type="button"
                        >
                          View Details
                        </button>
                        <button
                          aria-label={`Delete ${question.round.title} created ${formatCreated(question.createdAt)}`}
                          className="text-button danger"
                          onClick={() => setPendingDelete(question)}
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </section>

        <section aria-label="Playable configurations" className="designer-panel">
          {isBlankCanvas ? null : (
            <article className="scenario-design-card">
              <span className="status-chip published">built-in</span>
              <h3>{baseScenario.title}</h3>
              <p>
                {buildBuiltInQuestionLibrary(baseScenario).length} published
                questions
              </p>
              <button
                aria-label={`Clone scenario ${baseScenario.title}`}
                className="text-button"
                onClick={startScenario}
                type="button"
              >
                Clone Scenario
              </button>
            </article>
          )}
          {scopedDesigns.map((design) => (
            <article
              className={
                design.id === selectedDesignId
                  ? "scenario-design-card selected"
                  : "scenario-design-card"
              }
              key={design.id}
            >
              <div className="library-card-heading">
                <span className={`status-chip ${design.status}`}>
                  {design.status}
                </span>
                <small>Version {design.version}</small>
              </div>
              <h3>{design.title}</h3>
              <p className="scenario-design-parent">
                {isBlankCanvas
                  ? "Built from scratch"
                  : `Based on ${baseScenario.title}`}
              </p>
              <p>{design.questionRefs.length} pinned question revisions</p>
              <div className="library-actions">
                <button
                  aria-label={`Create question for ${design.title}`}
                  className="text-button"
                  onClick={() => createQuestionForScenario(design)}
                  type="button"
                >
                  Create Question
                </button>
                {design.status === "draft" ? (
                  <>
                    <button
                      aria-label={`Edit draft scenario ${design.title}`}
                      className="text-button"
                      onClick={() => openScenarioDraft(design)}
                      type="button"
                    >
                      Edit Draft
                    </button>
                    <button
                      aria-label={`Delete draft scenario ${design.title}`}
                      className="text-button danger"
                      onClick={() => setPendingScenarioDelete(design)}
                      type="button"
                    >
                      Delete Draft
                    </button>
                  </>
                ) : null}
                {design.status === "published" ? (
                  <>
                    <button
                      aria-label={`Create new version of ${design.title}`}
                      className="text-button"
                      onClick={() => openNextScenarioVersion(design)}
                      type="button"
                    >
                      New Version
                    </button>
                    <button
                      aria-label={`Clone scenario ${design.title}`}
                      className="text-button"
                      onClick={() => openScenarioClone(design)}
                      type="button"
                    >
                      Clone
                    </button>
                    <button
                      aria-label={`Deactivate scenario ${design.title}`}
                      className="text-button"
                      onClick={() =>
                        void changeScenarioAvailability(design, false)
                      }
                      type="button"
                    >
                      Make Inactive
                    </button>
                  </>
                ) : null}
                {design.status === "inactive" ? (
                  <>
                    <button
                      aria-label={`Reactivate scenario ${design.title}`}
                      className="text-button"
                      onClick={() =>
                        void changeScenarioAvailability(design, true)
                      }
                      type="button"
                    >
                      Reactivate
                    </button>
                    <button
                      aria-label={`Clone scenario ${design.title}`}
                      className="text-button"
                      onClick={() => openScenarioClone(design)}
                      type="button"
                    >
                      Clone
                    </button>
                    <button
                      aria-label={`Delete scenario ${design.title}`}
                      className="text-button danger"
                      onClick={() => setPendingScenarioDelete(design)}
                      type="button"
                    >
                      Delete Scenario
                    </button>
                  </>
                ) : null}
              </div>
            </article>
          ))}
          {status ? (
            <StatusNotice message={status} onDismiss={() => setStatus("")} />
          ) : null}
        </section>
      </div>

      {pendingDelete ? (
        <div className="confirmation-backdrop">
          <section
            aria-labelledby="delete-question-title"
            aria-modal="true"
            className="confirmation-dialog"
            role="dialog"
          >
            <p className="eyebrow">Permanent action</p>
            <h2 id="delete-question-title">Delete unused question?</h2>
            <p>
              You are about to permanently delete{" "}
              <strong>{pendingDelete.round.title}</strong> version{" "}
              {pendingDelete.version}. This cannot be undone.
            </p>
            <div className="confirmation-actions">
              <button
                className="secondary-button"
                onClick={() => setPendingDelete(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="danger-button"
                onClick={() => void deleteQuestion()}
                type="button"
              >
                Delete Question
              </button>
            </div>
          </section>
        </div>
      ) : null}
      {pendingScenarioDelete ? (
        <div className="confirmation-backdrop">
          <section
            aria-labelledby="delete-scenario-title"
            aria-modal="true"
            className="confirmation-dialog"
            role="dialog"
          >
            <p className="eyebrow">Permanent action</p>
            <h2 id="delete-scenario-title">
              {pendingScenarioDelete.status === "draft"
                ? "Delete draft scenario?"
                : "Permanently delete scenario?"}
            </h2>
            <p>
              You are about to delete <strong>{pendingScenarioDelete.title}</strong>
              {pendingScenarioDelete.status === "inactive"
                ? " and all of its saved scenario versions"
                : ""}.
              {" "}Its questions will not be deleted, and previous play history
              will remain available.
            </p>
            <div className="confirmation-actions">
              <button
                className="secondary-button"
                onClick={() => setPendingScenarioDelete(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="danger-button"
                onClick={() => void deleteScenario()}
                type="button"
              >
                {pendingScenarioDelete.status === "draft"
                  ? "Delete Draft"
                  : "Delete Scenario"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
      {blankChoiceOpen ? (
        <div
          className="confirmation-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setBlankChoiceOpen(false);
          }}
        >
          <section
            aria-labelledby="blank-choice-title"
            aria-modal="true"
            className="confirmation-dialog build-choice-dialog"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                setBlankChoiceOpen(false);
              }
            }}
            role="dialog"
          >
            <p className="eyebrow">New scenario</p>
            <h2 id="blank-choice-title">How would you like to build it?</h2>
            <p>Pick a starting point. Either one opens an editable draft.</p>
            <div className="build-choice-options">
              <button
                autoFocus
                className="build-choice primary"
                onClick={openAiImport}
                type="button"
              >
                <strong>Autogenerate with AI help</strong>
                <small>
                  Describe the scenario, copy the generated prompt into Claude,
                  ChatGPT, or Gemini, and import the JSON it returns as a
                  complete draft in one step.
                </small>
              </button>
              <button
                className="build-choice"
                onClick={startBlankScenario}
                type="button"
              >
                <strong>Start from Scratch</strong>
                <small>
                  Begin with an empty canvas and configure every stage, question,
                  and consequence yourself.
                </small>
              </button>
            </div>
            <div className="confirmation-actions">
              <button
                className="secondary-button"
                onClick={() => setBlankChoiceOpen(false)}
                type="button"
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      ) : null}
      {detailQuestion ? (
        <QuestionDetailDialog
          onClose={() => setDetailQuestion(null)}
          question={detailQuestion}
        />
      ) : null}
    </main>
  );
}

function CopyFixes({ warnings }: { warnings: string[] }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [warnings]);
  return (
    <div className="ai-import-prompt-actions">
      <button
        className="secondary-button"
        onClick={() =>
          void navigator.clipboard
            .writeText(buildBlueprintFixPrompt(warnings))
            .then(() => setCopied(true), () => setCopied(false))
        }
        type="button"
      >
        {copied ? "Copied" : "Copy fixes for your AI"}
      </button>
      <small>
        If an AI wrote this, paste the list into the same conversation, then
        import the new JSON.
      </small>
    </div>
  );
}

function DesignerHeader({
  backLabel = "Back to Simulator",
  eyebrow,
  title,
  onBack,
  onHelp,
}: {
  backLabel?: string;
  eyebrow: string;
  title: string;
  onBack: () => void;
  onHelp?: () => void;
}) {
  return (
    <header className="designer-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
      </div>
      <div className="designer-header-actions">
        {onHelp ? (
          <button className="secondary-button" onClick={onHelp} type="button">
            How simulation works
          </button>
        ) : null}
        <button className="secondary-button" onClick={onBack} type="button">
          {backLabel}
        </button>
      </div>
    </header>
  );
}

function AiScenarioImport({
  onCancel,
  onImport,
  onOpenHelp,
}: {
  onCancel: () => void;
  onImport: (raw: string) => Promise<string[]>;
  onOpenHelp?: () => void;
}) {
  const [description, setDescription] = useState("");
  const [industry, setIndustry] = useState("");
  const [title, setTitle] = useState("");
  const [mandate, setMandate] = useState("");
  const [constraints, setConstraints] = useState("");
  const [startingCapital, setStartingCapital] = useState("");
  const [stageCount, setStageCount] = useState(
    String(DEFAULT_BLUEPRINT_STAGES),
  );
  const [questionsPerStage, setQuestionsPerStage] = useState("4");
  const [prompt, setPrompt] = useState("");
  const [copied, setCopied] = useState(false);
  const [json, setJson] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  function generatePrompt() {
    const parsedCount = Number.parseInt(stageCount, 10);
    const parsedQuestions = Number.parseInt(questionsPerStage, 10);
    const parsedCapital = Number.parseInt(startingCapital, 10);
    setPrompt(
      buildScenarioBlueprintPrompt({
        description,
        industry: industry.trim() || undefined,
        title: title.trim() || undefined,
        mandate: mandate.trim() || undefined,
        constraints: constraints.split("\n"),
        startingCapital: Number.isNaN(parsedCapital)
          ? undefined
          : parsedCapital,
        stageCount: Number.isNaN(parsedCount) ? undefined : parsedCount,
        questionsPerStage: Number.isNaN(parsedQuestions)
          ? undefined
          : parsedQuestions,
      }),
    );
    setCopied(false);
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function runImport() {
    setImporting(true);
    setErrors([]);
    const result = await onImport(json);
    setErrors(result);
    setImporting(false);
  }

  return (
    <main className="designer-shell">
      <DesignerHeader
        backLabel="Back to Scenario Designer"
        eyebrow="Autogenerate with AI help"
        onBack={onCancel}
        onHelp={onOpenHelp}
        title="Draft a scenario with AI"
      />
      <div className="scenario-builder-grid two-step">
        <section className="designer-panel">
          <div className="section-heading compact">
            <span>Step 1</span>
            <h2>Describe the scenario and generate a prompt</h2>
          </div>
          <p className="designer-help">
            Describe the transformation challenge you want to simulate. We build
            a detailed prompt you can paste into Claude, ChatGPT, or Gemini. The
            assistant returns JSON you paste back in Step 2. Everything below
            the description is optional — leave a field blank and the assistant
            decides it for you.
          </p>
          <label className="designer-field">
            <span>Scenario description</span>
            <textarea
              onChange={(event) => setDescription(event.target.value)}
              placeholder="e.g. A regional bank scaling AI across customer service and fraud detection while under regulatory scrutiny."
              rows={5}
              value={description}
            />
          </label>
          <label className="designer-field">
            <span>Scenario name (optional)</span>
            <input
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ward Zero"
              value={title}
            />
          </label>
          <label className="designer-field">
            <span>Executive mandate (optional)</span>
            <textarea
              onChange={(event) => setMandate(event.target.value)}
              placeholder="e.g. Cut diagnostic turnaround by 30% within a year without adding headcount."
              rows={3}
              value={mandate}
            />
          </label>
          <label className="designer-field">
            <span>Known constraints (optional, one per line)</span>
            <textarea
              onChange={(event) => setConstraints(event.target.value)}
              placeholder={"Fragmented EHR data\nClinician skepticism"}
              rows={4}
              value={constraints}
            />
          </label>
          <div className="designer-form-grid">
            <label className="designer-field">
              <span>Industry (optional)</span>
              <input
                onChange={(event) => setIndustry(event.target.value)}
                placeholder="Financial services"
                value={industry}
              />
            </label>
            <label className="designer-field">
              <span>Investment envelope in USD (optional)</span>
              <input
                min={0}
                onChange={(event) => setStartingCapital(event.target.value)}
                placeholder="30000000"
                step={1_000_000}
                type="number"
                value={startingCapital}
              />
            </label>
            <label className="designer-field">
              <span>Number of stages</span>
              <input
                max={MAX_SCENARIO_STAGES}
                min={MIN_BLUEPRINT_STAGES}
                onChange={(event) => setStageCount(event.target.value)}
                placeholder={String(DEFAULT_BLUEPRINT_STAGES)}
                type="number"
                value={stageCount}
              />
            </label>
            <label className="designer-field">
              <span>Number of questions per stage</span>
              <input
                min={1}
                onChange={(event) => setQuestionsPerStage(event.target.value)}
                placeholder="4"
                type="number"
                value={questionsPerStage}
              />
            </label>
          </div>
          <button
            className="secondary-button"
            disabled={!description.trim()}
            onClick={generatePrompt}
            type="button"
          >
            Generate Prompt
          </button>
        </section>

        <section className="designer-panel">
          <div className="section-heading compact">
            <span>Step 2</span>
            <h2>Paste the JSON and import</h2>
          </div>
          <p className="designer-help">
            Paste the JSON the assistant returned. It is validated before
            anything is saved; a valid import opens as an editable draft.
          </p>
          <label className="designer-field">
            <span>Generated scenario JSON</span>
            <textarea
              onChange={(event) => setJson(event.target.value)}
              placeholder="Paste the JSON object here"
              rows={12}
              value={json}
            />
          </label>
          {errors.length > 0 ? (
            <div className="validation-summary">
              <span className="validation-score">
                {errors.length} {errors.length === 1 ? "issue" : "issues"} to fix
              </span>
              <ul>
                {errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
              <CopyFixes warnings={errors} />
            </div>
          ) : null}
          <div className="wizard-actions">
            <button className="secondary-button" onClick={onCancel} type="button">
              Cancel
            </button>
            <button
              className="primary-button"
              disabled={!json.trim() || importing}
              onClick={() => void runImport()}
              type="button"
            >
              {importing ? "Importing…" : "Import & Create Draft"}
            </button>
          </div>
        </section>

        {/* Spans both steps: the prompt is the longest content on the page and
            is unreadable squeezed into one column. */}
        {prompt ? (
          <section className="designer-panel ai-import-prompt">
            <div className="section-heading compact">
              <span>Your prompt</span>
              <h2>Hand this to the assistant</h2>
            </div>
            <div className="ai-import-prompt-actions">
              <button
                className="primary-button"
                onClick={() => void copyPrompt()}
                type="button"
              >
                {copied ? "Copied" : "Copy Prompt"}
              </button>
              <small>
                Paste it into Claude, ChatGPT, or Gemini, then bring the JSON it
                returns back to Step 2.
              </small>
            </div>
            <textarea
              aria-label="Generated prompt"
              readOnly
              rows={20}
              value={prompt}
            />
          </section>
        ) : null}
      </div>
    </main>
  );
}

function QuestionUsageIndicator({
  question,
  scenarios,
}: {
  question: QuestionRevision;
  scenarios: ScenarioUsage[];
}) {
  const [open, setOpen] = useState(false);
  const label =
    scenarios.length === 0
      ? "Unused"
      : `Used by ${scenarios.length} ${
          scenarios.length === 1 ? "scenario" : "scenarios"
        }`;

  return (
    <div
      className="question-usage"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        aria-expanded={open}
        aria-label={`Usage for ${question.round.title} version ${question.version}`}
        className={`question-usage-chip ${
          scenarios.length === 0 ? "unused" : ""
        }`}
        onBlur={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        type="button"
      >
        {label}
      </button>
      {open ? (
        <div
          aria-label={`Scenarios using ${question.round.title}`}
          className="question-usage-popover"
          role="tooltip"
        >
          <strong>{question.round.title}</strong>
          {scenarios.length === 0 ? (
            <p>Not used by any scenario.</p>
          ) : (
            <>
              <p>Referenced by:</p>
              <ul>
                {scenarios.map((scenario) => (
                  <li key={scenario.id}>{scenario.title}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

function QuestionWizard({
  baseScenario,
  draft,
  lockedStageLabel,
  step,
  status,
  onChange,
  onBack,
  onNext,
  onCancel,
  onDismissStatus,
  onOpenHelp,
  onSaveDraft,
  onPublish,
}: {
  baseScenario: PlayableScenario;
  draft: QuestionRevision;
  lockedStageLabel: string | null;
  step: number;
  status: string;
  onChange: (draft: QuestionRevision) => void;
  onBack: () => void;
  onNext: () => void;
  onCancel: () => void;
  onDismissStatus: () => void;
  onOpenHelp?: () => void;
  onSaveDraft: () => void;
  onPublish: () => void;
}) {
  const errors = validateQuestion(draft);

  function updateRound(update: Partial<ScenarioRound>) {
    onChange({ ...draft, round: { ...draft.round, ...update } });
  }

  function changeStage(stageId: string) {
    const stage = baseScenario.rounds.find((round) => round.id === stageId);
    if (!stage) return;
    onChange({
      ...draft,
      stageId,
      round: { ...draft.round, sequence: stage.sequence },
    });
  }

  function updateEvidence(index: number, update: Partial<EvidenceItem>) {
    updateRound({
      evidence: draft.round.evidence.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...update } : item,
      ),
    });
  }

  function updateOption(
    index: number,
    update: Partial<ScenarioRound["options"][number]>,
  ) {
    updateRound({
      options: draft.round.options.map((option, optionIndex) =>
        optionIndex === index ? { ...option, ...update } : option,
      ),
    });
  }

  function updateMetric(optionIndex: number, metric: MetricKey, delta: number) {
    const option = draft.round.options[optionIndex];
    const effects = option.effects.filter((effect) => effect.metric !== metric);
    if (delta !== 0) effects.push({ metric, delta });
    updateOption(optionIndex, { effects });
  }

  return (
    <main className="designer-shell">
      <DesignerHeader
        backLabel="Back to Scenario Designer"
        eyebrow={`Question wizard · Step ${step + 1} of ${STEPS.length}`}
        onBack={onCancel}
        onHelp={onOpenHelp}
        title={STEPS[step]}
      />
      <nav aria-label="Question wizard progress" className="wizard-progress">
        {STEPS.map((label, index) => (
          <span
            className={
              index === step ? "active" : index < step ? "complete" : ""
            }
            key={label}
          >
            {index + 1}
            <small>{label}</small>
          </span>
        ))}
      </nav>
      <div className="wizard-layout">
        <section className="designer-panel wizard-form">
          {step === 0 ? (
            <div className="designer-form-grid">
              {lockedStageLabel ? (
                <div className="designer-field">
                  <span>Decision stage</span>
                  <p className="designer-locked-value">{lockedStageLabel}</p>
                  <small>This question is being authored for this stage.</small>
                </div>
              ) : (
                <label className="designer-field">
                  <span>Decision stage</span>
                  <select
                    onChange={(event) => changeStage(event.target.value)}
                    value={draft.stageId}
                  >
                    {baseScenario.rounds.map((round) => (
                      <option key={round.id} value={round.id}>
                        {round.sequence}. {round.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="designer-field">
                <span>Primary stakeholder</span>
                <input
                  onChange={(event) =>
                    updateRound({ stakeholder: event.target.value })
                  }
                  value={draft.round.stakeholder}
                />
              </label>
              <label className="designer-field wide">
                <span>Question title</span>
                <input
                  onChange={(event) => updateRound({ title: event.target.value })}
                  value={draft.round.title}
                />
              </label>
              <label className="designer-field wide">
                <span>Decision prompt</span>
                <input
                  onChange={(event) =>
                    updateRound({ decision: event.target.value })
                  }
                  value={draft.round.decision}
                />
              </label>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="designer-form-grid">
              <label className="designer-field wide">
                <span>Situation briefing</span>
                <textarea
                  onChange={(event) =>
                    updateRound({ briefing: event.target.value })
                  }
                  rows={7}
                  value={draft.round.briefing}
                />
              </label>
              <label className="designer-field wide">
                <span>Strategic tension</span>
                <input
                  onChange={(event) =>
                    updateRound({ tension: event.target.value })
                  }
                  value={draft.round.tension}
                />
              </label>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="wizard-stack">
              {draft.round.evidence.map((item, index) => (
                <fieldset className="editor-card" key={item.id}>
                  <legend>Evidence item {index + 1}</legend>
                  <label className="designer-field">
                    <span>Evidence type</span>
                    <select
                      onChange={(event) =>
                        updateEvidence(index, {
                          type: event.target.value as EvidenceItem["type"],
                        })
                      }
                      value={item.type}
                    >
                      <option value="brief">Brief</option>
                      <option value="financial">Financial</option>
                      <option value="risk">Risk</option>
                      <option value="people">People</option>
                      <option value="operations">Operations</option>
                    </select>
                  </label>
                  <label className="designer-field">
                    <span>Title</span>
                    <input
                      onChange={(event) =>
                        updateEvidence(index, { title: event.target.value })
                      }
                      value={item.title}
                    />
                  </label>
                  <label className="designer-field">
                    <span>Summary</span>
                    <input
                      onChange={(event) =>
                        updateEvidence(index, { summary: event.target.value })
                      }
                      value={item.summary}
                    />
                  </label>
                  <label className="designer-field">
                    <span>Detail</span>
                    <textarea
                      onChange={(event) =>
                        updateEvidence(index, { detail: event.target.value })
                      }
                      rows={4}
                      value={item.detail}
                    />
                  </label>
                </fieldset>
              ))}
              <button
                className="secondary-button"
                onClick={() =>
                  updateRound({
                    evidence: [
                      ...draft.round.evidence,
                      {
                        id: `${draft.round.id}-evidence-${draft.round.evidence.length + 1}`,
                        type: "brief",
                        title: "",
                        summary: "",
                        detail: "",
                      },
                    ],
                  })
                }
                type="button"
              >
                Add Evidence Item
              </button>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="wizard-stack">
              {draft.round.options.length === 2 ? (
                <p className="choice-minimum-note">
                  Two choices remain, which is the minimum. Add another choice
                  before removing one of these.
                </p>
              ) : null}
              {draft.round.options.map((option, index) => (
                <fieldset className="editor-card" key={option.id}>
                  <legend>Decision choice {index + 1}</legend>
                  {draft.round.options.length > 2 ? (
                    <button
                      aria-label={`Remove decision choice ${index + 1}`}
                      className="remove-choice-button"
                      onClick={() =>
                        onChange(removeDecisionChoice(draft, option.id))
                      }
                      type="button"
                    >
                      Remove choice
                    </button>
                  ) : null}
                  <label className="designer-field">
                    <span>Choice title</span>
                    <input
                      onChange={(event) =>
                        updateOption(index, { title: event.target.value })
                      }
                      value={option.title}
                    />
                  </label>
                  <label className="designer-field">
                    <span>Summary</span>
                    <textarea
                      onChange={(event) =>
                        updateOption(index, { summary: event.target.value })
                      }
                      rows={3}
                      value={option.summary}
                    />
                  </label>
                  <label className="designer-field">
                    <span>Tradeoff</span>
                    <input
                      onChange={(event) =>
                        updateOption(index, { tradeoff: event.target.value })
                      }
                      value={option.tradeoff}
                    />
                  </label>
                  <label className="designer-field">
                    <span>Budget cost</span>
                    <input
                      min={0}
                      onChange={(event) =>
                        updateOption(index, {
                          budgetCost: Number(event.target.value),
                        })
                      }
                      type="number"
                      value={option.budgetCost}
                    />
                  </label>
                </fieldset>
              ))}
              <button
                className="secondary-button add-choice-button"
                onClick={() => onChange(addDecisionChoice(draft))}
                type="button"
              >
                Add Decision Choice
              </button>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="wizard-stack">
              {draft.round.options.map((option, optionIndex) => (
                <fieldset className="editor-card" key={option.id}>
                  <legend>{option.title || `Choice ${optionIndex + 1}`}</legend>
                  <p className="designer-help">
                    Use positive or negative whole-number changes. Zero means no
                    effect.
                  </p>
                  <div className="metric-editor-grid">
                    {METRICS.map((metric) => (
                      <label className="designer-field" key={metric.key}>
                        <span>{metric.label}</span>
                        <input
                          max={30}
                          min={-30}
                          onChange={(event) =>
                            updateMetric(
                              optionIndex,
                              metric.key,
                              Number(event.target.value),
                            )
                          }
                          type="number"
                          value={
                            option.effects.find(
                              (effect) => effect.metric === metric.key,
                            )?.delta ?? 0
                          }
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          ) : null}

          {step === 5 ? (
            <div className="wizard-stack">
              {draft.round.options.map((option, index) => (
                <fieldset className="editor-card" key={option.id}>
                  <legend>{option.title || `Choice ${index + 1}`}</legend>
                  <label className="designer-field">
                    <span>Framework mapping</span>
                    <input
                      onChange={(event) =>
                        updateOption(index, { framework: event.target.value })
                      }
                      value={option.framework}
                    />
                  </label>
                  <label className="designer-field">
                    <span>Coaching explanation</span>
                    <textarea
                      onChange={(event) =>
                        updateOption(index, { coaching: event.target.value })
                      }
                      rows={3}
                      value={option.coaching}
                    />
                  </label>
                  <label className="designer-field">
                    <span>Practical next action</span>
                    <textarea
                      onChange={(event) =>
                        updateOption(index, { action: event.target.value })
                      }
                      rows={2}
                      value={option.action}
                    />
                  </label>
                  <label className="designer-field">
                    <span>Tags</span>
                    <input
                      onChange={(event) =>
                        updateOption(index, {
                          tags: event.target.value
                            .split(",")
                            .map((tag) => tag.trim())
                            .filter(Boolean),
                        })
                      }
                      value={option.tags.join(", ")}
                    />
                  </label>
                </fieldset>
              ))}
            </div>
          ) : null}

          {step === 6 ? (
            <div className="validation-summary">
              <span
                className={`validation-score ${errors.length === 0 ? "ready" : ""}`}
              >
                {errors.length === 0 ? "Ready to publish" : `${errors.length} items to fix`}
              </span>
              {errors.length === 0 ? (
                <p>
                  This revision is complete. Publishing makes it immutable and
                  available to scenario pools.
                </p>
              ) : (
                <ul>
                  {errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}
              <div className="version-contract">
                <strong>{draft.round.title || "Untitled question"}</strong>
                <span>Version: {draft.version}</span>
                <p>
                  Existing scenarios will not change. Add this revision or use
                  the explicit upgrade workflow after publishing.
                </p>
              </div>
            </div>
          ) : null}

          {status ? (
            <StatusNotice message={status} onDismiss={onDismissStatus} />
          ) : null}

          <div className="wizard-actions">
            <button
              className="text-button"
              onClick={onSaveDraft}
              type="button"
            >
              Save Draft
            </button>
            {step > 0 ? (
              <button
                className="secondary-button"
                onClick={onBack}
                type="button"
              >
                Previous Step
              </button>
            ) : null}
            {step < STEPS.length - 1 ? (
              <button
                className="primary-button"
                onClick={onNext}
                type="button"
              >
                Next Step
              </button>
            ) : (
              <button
                className="primary-button"
                disabled={errors.length > 0}
                onClick={onPublish}
                type="button"
              >
                Publish Question
              </button>
            )}
          </div>
        </section>

        <QuestionPreview question={draft} />
      </div>
    </main>
  );
}

/**
 * Deliberate cross-scenario reuse. Mirrors ScenarioPickerDialog's search-and-
 * listbox pattern, and names the scenario each revision comes from so nothing
 * is attached without the author knowing its provenance.
 */
function ReuseQuestionDialog({
  options,
  stageTitle,
  onCancel,
  onSelect,
}: {
  options: ReusableQuestion[];
  stageTitle: string;
  onCancel: () => void;
  onSelect: (question: QuestionRevision) => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const describe = (entry: ReusableQuestion) =>
    entry.sourceTitles.length > 0
      ? entry.sourceTitles.join(", ")
      : "Not used in any scenario yet";

  const search = query.trim().toLowerCase();
  const matches = search
    ? options.filter((entry) =>
        `${entry.question.round.title} ${describe(entry)}`
          .toLowerCase()
          .includes(search),
      )
    : options;
  const activeOption = matches[activeIndex] ?? null;

  const listRef = useActiveOptionInView(activeIndex);

  function moveActive(step: number) {
    if (matches.length === 0) return;
    setActiveIndex((index) => {
      const next = index + step;
      if (next < 0) return matches.length - 1;
      if (next >= matches.length) return 0;
      return next;
    });
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === "Enter" && activeOption) {
      event.preventDefault();
      onSelect(activeOption.question);
    }
  }

  return (
    <div
      className="confirmation-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <section
        aria-labelledby="reuse-question-title"
        aria-modal="true"
        className="confirmation-dialog scenario-picker-dialog"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            onCancel();
          }
        }}
        role="dialog"
      >
        <p className="eyebrow">Question library</p>
        <h2 id="reuse-question-title">Reuse a question from another scenario</h2>
        <p>
          Pin a published question from any scenario into
          {stageTitle ? ` “${stageTitle}”` : " this stage"}. The revision is
          pinned as it is today and will not change underneath this scenario.
        </p>
        <div className="scenario-picker-search">
          <label className="designer-field" htmlFor="reuse-question-search">
            <span>Find a question</span>
            <input
              aria-activedescendant={
                activeOption
                  ? `reuse-option-${questionRevisionKey(activeOption.question)}`
                  : undefined
              }
              aria-autocomplete="list"
              aria-controls="reuse-question-listbox"
              aria-expanded="true"
              autoComplete="off"
              autoFocus
              id="reuse-question-search"
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Type a question or scenario name"
              role="combobox"
              type="text"
              value={query}
            />
          </label>
          {matches.length === 0 ? (
            <p className="scenario-picker-empty">
              {options.length === 0
                ? "There are no other published questions to reuse yet."
                : `No questions match “${query.trim()}”.`}
            </p>
          ) : (
            <ul
              aria-label="Questions"
              className="scenario-picker-list"
              ref={listRef}
              id="reuse-question-listbox"
              role="listbox"
            >
              {matches.map((entry, index) => {
                const key = questionRevisionKey(entry.question);
                return (
                  <li
                    aria-selected={index === activeIndex}
                    className={`scenario-picker-option${
                      index === activeIndex ? " active" : ""
                    }`}
                    id={`reuse-option-${key}`}
                    key={key}
                    onClick={() => onSelect(entry.question)}
                    onMouseEnter={() => setActiveIndex(index)}
                    role="option"
                  >
                    <span className={`status-chip ${entry.question.origin}`}>
                      {entry.question.origin}
                    </span>
                    <strong>{entry.question.round.title}</strong>
                    <small>
                      Version {entry.question.version} · {describe(entry)}
                    </small>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="confirmation-actions">
          <button className="secondary-button" onClick={onCancel} type="button">
            Cancel
          </button>
        </div>
      </section>
    </div>
  );
}

function ScenarioPickerDialog({
  baseScenarios,
  cancelLabel,
  scenarioDesigns,
  onCancel,
  onSelect,
  onStartBlank,
}: {
  baseScenarios: PlayableScenario[];
  cancelLabel: string;
  scenarioDesigns: ScenarioDesign[];
  onCancel: () => void;
  onSelect: (scenarioId: string) => void;
  onStartBlank?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const parentTitle = (baseScenarioId: string) =>
    baseScenarios.find((scenario) => scenario.id === baseScenarioId)?.title ??
    "a built-in scenario";

  const options = [
    ...baseScenarios.map((scenario) => ({
      id: scenario.id,
      status: "published",
      badge: "built-in",
      title: scenario.title,
      meta: scenario.industry,
    })),
    ...scenarioDesigns.map((design) => ({
      id: design.id,
      status: design.status,
      badge: design.status,
      title: design.title,
      meta: `Based on ${parentTitle(design.baseScenarioId)} · version ${
        design.version
      }`,
    })),
  ];
  const search = query.trim().toLowerCase();
  const matches = search
    ? options.filter((option) =>
        `${option.title} ${option.meta}`.toLowerCase().includes(search),
      )
    : options;
  const activeOption = matches[activeIndex] ?? null;

  const listRef = useActiveOptionInView(activeIndex);

  function moveActive(step: number) {
    if (matches.length === 0) return;
    setActiveIndex((index) => {
      const next = index + step;
      if (next < 0) return matches.length - 1;
      if (next >= matches.length) return 0;
      return next;
    });
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveActive(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveActive(-1);
    } else if (event.key === "Enter" && activeOption) {
      event.preventDefault();
      onSelect(activeOption.id);
    }
  }

  return (
    <div
      className="confirmation-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <section
        aria-labelledby="scenario-picker-title"
        aria-modal="true"
        className="confirmation-dialog scenario-picker-dialog"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            onCancel();
          }
        }}
        role="dialog"
      >
        <p className="eyebrow">Authoring workspace</p>
        <h2 id="scenario-picker-title">Choose a scenario to work on</h2>
        <p>
          {onStartBlank
            ? "Open a built-in scenario or one of your saved configurations, or start a new scenario from nothing."
            : "Open a built-in scenario or one of your saved configurations to start authoring."}
        </p>
        <div className="scenario-picker-search">
          <label className="designer-field" htmlFor="scenario-picker-search">
            <span>Find a scenario</span>
            <input
              aria-activedescendant={
                activeOption ? `scenario-option-${activeOption.id}` : undefined
              }
              aria-autocomplete="list"
              aria-controls="scenario-picker-listbox"
              aria-expanded="true"
              autoComplete="off"
              autoFocus
              id="scenario-picker-search"
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Type a scenario or industry name"
              role="combobox"
              type="text"
              value={query}
            />
          </label>
          {matches.length === 0 ? (
            <p className="scenario-picker-empty">
              No scenarios match “{query.trim()}”.
            </p>
          ) : (
            <ul
              aria-label="Scenarios"
              className="scenario-picker-list"
              ref={listRef}
              id="scenario-picker-listbox"
              role="listbox"
            >
              {matches.map((option, index) => (
                <li
                  aria-selected={index === activeIndex}
                  className={`scenario-picker-option${
                    index === activeIndex ? " active" : ""
                  }`}
                  id={`scenario-option-${option.id}`}
                  key={option.id}
                  onClick={() => onSelect(option.id)}
                  onMouseEnter={() => setActiveIndex(index)}
                  role="option"
                >
                  <span className={`status-chip ${option.status}`}>
                    {option.badge}
                  </span>
                  <strong>{option.title}</strong>
                  <small>{option.meta}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="confirmation-actions">
          <button className="secondary-button" onClick={onCancel} type="button">
            {cancelLabel}
          </button>
          {onStartBlank ? (
            <button
              className="primary-button"
              onClick={onStartBlank}
              type="button"
            >
              New Scenario
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function QuestionDetailDialog({
  question,
  onClose,
}: {
  question: QuestionRevision;
  onClose: () => void;
}) {
  const { round } = question;
  return (
    <div className="confirmation-backdrop">
      <section
        aria-labelledby="question-detail-title"
        aria-modal="true"
        className="confirmation-dialog question-detail-dialog"
        role="dialog"
      >
        <div className="question-detail-heading">
          <div>
            <p className="eyebrow">Read-only built-in question</p>
            <h2 id="question-detail-title">Question details</h2>
          </div>
          <button className="secondary-button" onClick={onClose} type="button">
            Close
          </button>
        </div>
        <span className="preview-stage">
          Stage {round.sequence} · {round.stakeholder || "Stakeholder"}
        </span>
        <h3>{round.title}</h3>
        <p className="question-detail-prompt">{round.decision}</p>

        <div className="question-detail-section">
          <h4>Situation briefing</h4>
          <p>{round.briefing}</p>
        </div>
        <div className="question-detail-section">
          <h4>Strategic tension</h4>
          <p>{round.tension}</p>
        </div>
        <div className="question-detail-section">
          <h4>Evidence</h4>
          <ul className="question-detail-evidence">
            {round.evidence.map((item) => (
              <li key={item.id}>
                <small>{item.type}</small>
                <strong>{item.title}</strong>
                <span>{item.summary}</span>
                <p>{item.detail}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="question-detail-section">
          <h4>Decision choices</h4>
          <div className="question-detail-choices">
            {round.options.map((option, index) => (
              <article key={option.id}>
                <h5>
                  {index + 1}. {option.title}
                </h5>
                <p>{option.summary}</p>
                <dl>
                  <div>
                    <dt>Tradeoff</dt>
                    <dd>{option.tradeoff}</dd>
                  </div>
                  <div>
                    <dt>Framework</dt>
                    <dd>{option.framework}</dd>
                  </div>
                  <div>
                    <dt>Coaching</dt>
                    <dd>{option.coaching}</dd>
                  </div>
                  <div>
                    <dt>Practical action</dt>
                    <dd>{option.action}</dd>
                  </div>
                </dl>
                <h6>Dimension impact</h6>
                <ul
                  aria-label={`Dimension impact of ${option.title}`}
                  className="question-detail-effects"
                >
                  {option.effects.map((effect) => (
                    <li key={`${option.id}-${effect.metric}`}>
                      <span>{metricLabel(effect.metric)}</span>
                      <strong className={effectTone(effect)}>
                        {formatDelta(effect.delta)}
                      </strong>
                    </li>
                  ))}
                </ul>
                {(option.delayedEffects ?? []).map((delayed, delayedIndex) => (
                  <div
                    className="question-detail-delayed"
                    key={`${option.id}-delayed-${delayedIndex}`}
                  >
                    <h6>
                      {delayed.label} · after {delayed.afterRounds}{" "}
                      {delayed.afterRounds === 1 ? "round" : "rounds"}
                    </h6>
                    <ul
                      aria-label={`Delayed dimension impact of ${option.title}: ${delayed.label}`}
                      className="question-detail-effects"
                    >
                      {delayed.effects.map((effect) => (
                        <li key={`${option.id}-${delayedIndex}-${effect.metric}`}>
                          <span>{metricLabel(effect.metric)}</span>
                          <strong className={effectTone(effect)}>
                            {formatDelta(effect.delta)}
                          </strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function QuestionPreview({ question }: { question: QuestionRevision }) {
  return (
    <aside className="designer-panel question-preview">
      <p className="eyebrow">Live player preview</p>
      <span className="preview-stage">
        Stage {question.round.sequence} · {question.round.stakeholder || "Stakeholder"}
      </span>
      <h2>{question.round.title || "Untitled decision"}</h2>
      <p>{question.round.briefing || "Your situation briefing appears here."}</p>
      <div className="tension-line">
        <span>Strategic tension</span>
        <strong>{question.round.tension || "Add the core tradeoff."}</strong>
      </div>
      <div className="preview-evidence">
        {question.round.evidence.map((item) => (
          <div key={item.id}>
            <small>{item.type}</small>
            <strong>{item.title || "Evidence title"}</strong>
            <span>{item.summary || "Evidence summary"}</span>
          </div>
        ))}
      </div>
      <div className="preview-options">
        {question.round.options.map((option, index) => (
          <div key={option.id}>
            <span>0{index + 1}</span>
            <strong>{option.title || `Decision choice ${index + 1}`}</strong>
            <small>{option.tradeoff || "Explain the tradeoff."}</small>
          </div>
        ))}
      </div>
    </aside>
  );
}
