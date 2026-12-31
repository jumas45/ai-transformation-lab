import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ExecutivePanel,
  ExecutiveReactions,
  ExecutiveVerdicts,
  MemoryNote,
} from "./ExecutiveViews";
import { RealCaseList, RealCaseNote } from "./RealCaseViews";
import { caseFor, casesIn } from "./real-cases";
import { ReadinessChart, Sparkline } from "./ReportChart";
import { buildRunInsights, buildTrajectory, netEffects } from "./run-insights";
import ScenarioDesigner from "./ScenarioDesigner";
import StatusNotice from "./StatusNotice";
import HelpPage from "./HelpPage";
import AiReviewPanel from "./AiReviewPanel";
import type { AiReviewRecord } from "./ai-review";
import {
  beginSimulation,
  buildCounterfactual,
  calculateOverallScore,
  calibrateConfigForScenario,
  continueSimulation,
  createConfigPreset,
  createRunSeed,
  createSimulation,
  generateExecutiveReport,
  getScenarioThresholdGuidance,
  getThresholdWarnings,
  openOptions,
  resolveScenarioRound,
  stageShortOfBudget,
  submitDecision,
  validateSimulationConfig,
  type CounterfactualResult,
  type ExecutiveReport,
  type GameMode,
  type SimulationConfig,
  type DecisionRecord,
  SimulationState,
  type ThresholdGuidance,
  type ThresholdPreset,
} from "./engine";
import {
  createLocalStorageAdapter,
  type CompletedRunRecord,
  type StoredSession,
} from "./local-storage-adapter";
import {
  buildBuiltInQuestionLibrary,
  materializeScenarioDesign,
  questionRevisionKey,
  selectPlayableScenarioDesigns,
  type QuestionRevision,
  type ScenarioDesign,
} from "./scenario-designer";
import {
  siliconHorizonScenario,
  type MetricKey,
  type PlayableScenario,
  type ScenarioRound,
} from "./scenario";
import { builtInScenarios, resolveBaseScenario } from "./scenario-packs";
import {
  parseRunExport,
  planRunImport,
  runExportFilename,
  serializeRunExport,
  type RunImportPlan,
} from "./run-transfer";
import {
  parentRoute,
  parentRouteLabel,
  routeBackLabel,
  parseAppRoute,
  pathForRoute,
  type AppRoute,
  type HomeSection,
} from "./routing";

const adapter = createLocalStorageAdapter();

/** What a first-time visitor sees selected. */
const DEFAULT_SCENARIO_ID = "agentic-ai-governance";

// Matches the styles.css breakpoint where the two setup steps stop sitting side
// by side and stack instead.
const STACKED_LAYOUT_MAX_WIDTH = 1080;

interface MetricDetail {
  key: MetricKey;
  shortLabel: string;
  label: string;
  description: string;
  measurement: string;
  highMeaning: string;
  lowMeaning: string;
  inverse?: boolean;
}

const METRIC_DETAILS: MetricDetail[] = [
  {
    key: "valueOutlook",
    shortLabel: "Value",
    label: "Value outlook",
    description:
      "The expected business benefit and confidence that AI investments will produce measurable outcomes.",
    measurement:
      "Decision effects on ROI, productivity, adoption, and durable capability are combined on a 0–100 scale.",
    highMeaning: "A credible value case with strong, measurable upside.",
    lowMeaning: "Benefits are unclear, delayed, or disconnected from outcomes.",
  },
  {
    key: "deliveryMomentum",
    shortLabel: "Momentum",
    label: "Delivery momentum",
    description:
      "The organization's ability to move AI initiatives from intent to useful production outcomes.",
    measurement:
      "Decision effects on capacity, delivery speed, time to value, and execution blockers are combined on a 0–100 scale.",
    highMeaning: "Teams are shipping useful capabilities with sustained pace.",
    lowMeaning: "Delivery is stalled, fragmented, or constrained.",
  },
  {
    key: "workforceTrust",
    shortLabel: "Trust",
    label: "Workforce trust",
    description:
      "Employee confidence that AI adoption is transparent, fair, useful, and supported.",
    measurement:
      "Decision effects on participation, communication, role clarity, skills, and psychological safety are combined on a 0–100 scale.",
    highMeaning: "Employees understand, trust, and participate in the change.",
    lowMeaning: "Resistance, anxiety, or disengagement threatens adoption.",
  },
  {
    key: "riskExposure",
    shortLabel: "Risk",
    label: "Risk exposure",
    description:
      "The combined security, compliance, operational, vendor, intellectual-property, and model risk currently carried.",
    measurement:
      "Risk introduced by decisions and incidents is offset by effective controls and mitigations on a 0–100 scale.",
    highMeaning: "Material risks are accumulating without adequate controls.",
    lowMeaning: "Risks are understood, contained, and within tolerance.",
    inverse: true,
  },
  {
    key: "governanceMaturity",
    shortLabel: "Governance",
    label: "Governance maturity",
    description:
      "The strength of decision rights, policies, accountability, oversight, and responsible-AI controls.",
    measurement:
      "Decision effects on guardrails, ownership, monitoring, approvals, and escalation paths are combined on a 0–100 scale.",
    highMeaning: "Controls are clear, proportionate, and embedded in delivery.",
    lowMeaning: "Accountability and guardrails are missing or mostly reactive.",
  },
  {
    key: "technicalResilience",
    shortLabel: "Resilience",
    label: "Technical resilience",
    description:
      "The ability of AI platforms and operating practices to remain reliable, secure, scalable, and recoverable.",
    measurement:
      "Decision effects on architecture, evaluation, observability, redundancy, and operational readiness are combined on a 0–100 scale.",
    highMeaning: "The technical foundation can scale and recover reliably.",
    lowMeaning: "Fragility, technical gaps, or single points of failure dominate.",
  },
  {
    key: "leadershipAlignment",
    shortLabel: "Alignment",
    label: "Leadership alignment",
    description:
      "The degree to which executives share priorities, tradeoffs, ownership, and a common transformation direction.",
    measurement:
      "Decision effects on stakeholder confidence, strategic clarity, commitments, and cross-functional agreement are combined on a 0–100 scale.",
    highMeaning: "Leaders reinforce a shared strategy and decision model.",
    lowMeaning: "Competing priorities and unresolved conflict slow execution.",
  },
  {
    key: "transformationDebt",
    shortLabel: "Debt",
    label: "Transformation debt",
    description:
      "The accumulated shortcuts, unresolved dependencies, capability gaps, and organizational obligations created while moving quickly.",
    measurement:
      "Debt added by fragmented or short-term choices is offset by investments that standardize, simplify, and close gaps on a 0–100 scale.",
    highMeaning: "Shortcuts and unresolved obligations threaten future progress.",
    lowMeaning: "Change is supported by sustainable capabilities and practices.",
    inverse: true,
  },
];

const PRESET_COPY: Record<
  ThresholdPreset,
  { title: string; description: string }
> = {
  balanced: {
    title: "Balanced",
    description: "Value, trust, resilience, and control carry equal weight.",
  },
  growth: {
    title: "Growth",
    description: "Higher upside targets with greater tolerance for risk and debt.",
  },
  resilience: {
    title: "Resilience",
    description: "Tighter risk, workforce, and transformation-debt guardrails.",
  },
};

function formatMoney(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)}M`;
  }
  return `$${value.toLocaleString()}`;
}

function outcomeFor(report: ExecutiveReport) {
  return report.goalAttainment.allMet ? "win" : "loss";
}

function toStoredSession(
  state: SimulationState,
  report?: ExecutiveReport,
): StoredSession {
  const timestamp = new Date().toISOString();

  return {
    id: state.sessionId,
    scenarioId: state.scenarioId,
    scenarioVersion: state.scenarioVersion,
    mode: state.configSnapshot.mode,
    createdAt: state.startedAt,
    updatedAt: timestamp,
    seed: state.seed ?? `${state.scenarioId}-${state.scenarioVersion}-legacy`,
    summary: {
      title: state.scenarioTitle,
      turn: Math.min(state.currentRoundIndex + 1, state.maxRounds),
      capital: state.resources.budgetRemaining,
      outcome: report ? outcomeFor(report) : "in-progress",
      score: report?.overallScore,
      trajectory: report?.trajectory,
    },
    snapshot: state,
  };
}

function plural(count: number): string {
  return count === 1 ? "play" : "plays";
}

/** A play already on this device is updated rather than added, so say which. */
function describeRunImport(added: number, replaced: number): string {
  const parts: string[] = [];
  if (added > 0) parts.push(`Imported ${added} ${plural(added)}`);
  if (replaced > 0) {
    parts.push(
      `${added > 0 ? "updated" : "Updated"} ${replaced} existing ${plural(
        replaced,
      )}`,
    );
  }
  return `${parts.join(" and ")}.`;
}

function isSimulationState(value: unknown): value is SimulationState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<SimulationState>;
  return (
    typeof candidate.sessionId === "string" &&
    typeof candidate.phase === "string" &&
    Array.isArray(candidate.decisions) &&
    Boolean(candidate.configSnapshot)
  );
}

function runDraftSignature(
  state: SimulationState,
  selectedOptionId: string,
  rationale: string,
): string {
  return JSON.stringify({ state, selectedOptionId, rationale });
}

export default function App() {
  const [gameState, setGameState] = useState<SimulationState | null>(null);
  const [mode, setMode] = useState<GameMode>("learning");
  const [preset, setPreset] = useState<ThresholdPreset>("balanced");
  const [config, setConfig] = useState<SimulationConfig>(() =>
    calibrateConfigForScenario(
      createConfigPreset("balanced", "learning"),
      // The registry entry, not the raw export: only the registry entry carries
      // the expanded question pool a run actually plays.
      resolveBaseScenario(DEFAULT_SCENARIO_ID) ?? siliconHorizonScenario,
    ),
  );
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [rationale, setRationale] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [completedRuns, setCompletedRuns] = useState<CompletedRunRecord[]>([]);
  const [inProgressSessions, setInProgressSessions] = useState<StoredSession[]>(
    [],
  );
  const [counterfactual, setCounterfactual] =
    useState<CounterfactualResult | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    runs: CompletedRunRecord[];
    plan: RunImportPlan;
  } | null>(null);
  const [route, setRoute] = useState<AppRoute>(() =>
    parseAppRoute(window.location.pathname),
  );
  const [storageHydrated, setStorageHydrated] = useState(false);
  const [designerDirty, setDesignerDirty] = useState(false);
  const [customQuestions, setCustomQuestions] = useState<QuestionRevision[]>([]);
  const [scenarioDesigns, setScenarioDesigns] = useState<ScenarioDesign[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState(
    DEFAULT_SCENARIO_ID,
  );
  const [designerScenarioId, setDesignerScenarioId] = useState<string | null>(
    null,
  );
  const [helpOrigin, setHelpOrigin] = useState<AppRoute>({
    kind: "home",
    section: "new",
  });
  const lastSavedRun = useRef<string | null>(null);
  const routeRef = useRef(route);
  const unsavedRef = useRef(false);

  // The button that moves a run on sits low on the page. Without this the next
  // screen opens part way down, past the situation it describes.
  const screenKey = [
    route.kind,
    gameState?.sessionId,
    gameState?.phase,
    gameState?.currentRoundIndex,
  ].join("|");
  const shownScreen = useRef(screenKey);
  useLayoutEffect(() => {
    if (shownScreen.current === screenKey) return;
    shownScreen.current = screenKey;
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [screenKey]);

  useEffect(() => {
    void Promise.all([
      adapter.listCompletedRuns(),
      adapter.listInProgressSessions(),
      adapter.listQuestionRevisions(),
      adapter.listScenarioDesigns(),
    ]).then(([completed, inProgress, questions, designs]) => {
      setCompletedRuns(completed);
      setInProgressSessions(inProgress);
      setCustomQuestions(questions);
      setScenarioDesigns(designs);
      setStorageHydrated(true);
    });
  }, []);

  // A design may pin questions borrowed from any scenario, not only its own
  // parent, so refs resolve against every built-in pack plus custom questions.
  const pinnableQuestions = useMemo(
    () => [
      ...builtInScenarios.flatMap((scenario) =>
        buildBuiltInQuestionLibrary(scenario),
      ),
      ...customQuestions,
    ],
    [customQuestions],
  );
  const availableScenarios = useMemo(() => {
    const custom = selectPlayableScenarioDesigns(scenarioDesigns).flatMap((design) => {
      const baseScenario =
        resolveBaseScenario(design.baseScenarioId) ?? siliconHorizonScenario;
      try {
        return [
          materializeScenarioDesign(
            design,
            baseScenario,
            pinnableQuestions,
          ),
        ];
      } catch {
        return [];
      }
    });
    return [...builtInScenarios, ...custom];
  }, [pinnableQuestions, scenarioDesigns]);
  const selectedScenario =
    availableScenarios.find((scenario) => scenario.id === selectedScenarioId) ??
    siliconHorizonScenario;
  const designerSelection = useMemo(() => {
    if (!designerScenarioId) return null;
    const design = scenarioDesigns.find(
      (candidate) => candidate.id === designerScenarioId,
    );
    const baseId = design ? design.baseScenarioId : designerScenarioId;
    const baseScenario = resolveBaseScenario(baseId);
    if (!baseScenario) return null;
    return { baseScenario, designId: design?.id ?? null };
  }, [designerScenarioId, scenarioDesigns]);
  const scenarioInPlay =
    gameState?.scenarioSnapshot ?? selectedScenario;

  const configErrors = useMemo(
    () => validateSimulationConfig(config),
    [config],
  );
  const thresholdGuidance = useMemo(
    () => getScenarioThresholdGuidance(selectedScenario),
    [selectedScenario],
  );
  const thresholdWarnings = useMemo(
    () => getThresholdWarnings(config, selectedScenario),
    [config, selectedScenario],
  );
  // A success threshold only means something relative to the scenario it is
  // set against, so switching scenarios re-derives it. Calibration is
  // idempotent, so a repeated run over the same scenario changes nothing.
  useEffect(() => {
    setConfig((current) =>
      calibrateConfigForScenario(current, selectedScenario),
    );
  }, [selectedScenario]);
  const currentRound = gameState
    ? resolveScenarioRound(
        scenarioInPlay,
        gameState,
        gameState.currentRoundIndex,
      )
    : null;
  const report =
    gameState?.phase === "complete"
      ? generateExecutiveReport(gameState, scenarioInPlay)
      : null;
  const aiReviewsForRun =
    completedRuns.find((run) => run.id === gameState?.sessionId)?.aiReviews ??
    [];
  const hasUnsavedRun =
    gameState !== null &&
    gameState.phase !== "complete" &&
    (lastSavedRun.current === null ||
      runDraftSignature(gameState, selectedOptionId, rationale) !==
        lastSavedRun.current);
  const hasUnsavedChanges = hasUnsavedRun || designerDirty;

  routeRef.current = route;
  unsavedRef.current = hasUnsavedChanges;

  useEffect(() => {
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!unsavedRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const nextRoute = parseAppRoute(window.location.pathname);
      if (
        unsavedRef.current &&
        !window.confirm(
          "You have unsaved changes. Leave this page and discard them?",
        )
      ) {
        window.history.pushState(
          {},
          "",
          pathForRoute(routeRef.current),
        );
        return;
      }
      setGameState(null);
      setSelectedOptionId("");
      setRationale("");
      setCounterfactual(null);
      setDesignerDirty(false);
      lastSavedRun.current = null;
      setRoute(nextRoute);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (!storageHydrated || route.kind !== "run" || gameState) return;

    const stored =
      route.source === "continue"
        ? inProgressSessions.find((session) => session.id === route.id)
        : route.source === "history"
          ? completedRuns.find((session) => session.id === route.id)
          : undefined;

    if (!stored || !isSimulationState(stored.snapshot)) {
      const fallback = parentRoute(route);
      window.history.replaceState({}, "", pathForRoute(fallback));
      setRoute(fallback);
      return;
    }

    setGameState(stored.snapshot);
    setMode(stored.snapshot.configSnapshot.mode);
    setPreset(stored.snapshot.configSnapshot.preset);
    setConfig(stored.snapshot.configSnapshot);
    setSelectedOptionId("");
    setRationale("");
    lastSavedRun.current = runDraftSignature(stored.snapshot, "", "");
  }, [
    completedRuns,
    gameState,
    inProgressSessions,
    route,
    storageHydrated,
  ]);

  function commitRoute(nextRoute: AppRoute, replace = false) {
    const path = pathForRoute(nextRoute);
    if (replace) {
      window.history.replaceState({}, "", path);
    } else {
      window.history.pushState({}, "", path);
    }
    setRoute(nextRoute);
  }

  function clearRunWorkspace() {
    setGameState(null);
    setSelectedOptionId("");
    setRationale("");
    setCounterfactual(null);
    setStatusMessage("");
    lastSavedRun.current = null;
  }

  function requestRoute(nextRoute: AppRoute) {
    if (
      hasUnsavedChanges &&
      !window.confirm(
        "You have unsaved changes. Leave this page and discard them?",
      )
    ) {
      return false;
    }
    clearRunWorkspace();
    setDesignerDirty(false);
    commitRoute(nextRoute);
    return true;
  }

  function openHelp() {
    const origin = route;
    if (requestRoute({ kind: "help" })) setHelpOrigin(origin);
  }

  function applyPreset(nextPreset: ThresholdPreset, nextMode = mode) {
    setPreset(nextPreset);
    setConfig(
      calibrateConfigForScenario(
        createConfigPreset(nextPreset, nextMode),
        selectedScenario,
      ),
    );
  }

  function handleModeChange(nextMode: GameMode) {
    setMode(nextMode);
    setConfig(
      calibrateConfigForScenario(
        createConfigPreset(preset, nextMode),
        selectedScenario,
      ),
    );
  }

  function updateThreshold(
    key:
      | "successThreshold"
      | "riskLimit"
      | "workforceFloor"
      | "debtLimit"
      | "consequenceSeverity",
    value: number,
  ) {
    setConfig((current) => ({ ...current, [key]: value }));
  }

  function handleLaunch() {
    if (configErrors.length > 0) return;
    const next = createSimulation(selectedScenario, config, {
      seed: createRunSeed(),
    });
    setGameState(next);
    lastSavedRun.current = null;
    commitRoute({ kind: "run", source: "new", id: next.sessionId });
    setStatusMessage("");
    setCounterfactual(null);
  }

  function handleBegin() {
    if (!gameState) return;
    setGameState(beginSimulation(gameState));
  }

  function handleResumeSavedSession(saved: StoredSession) {
    if (!isSimulationState(saved.snapshot)) {
      setStatusMessage(
        "This saved session is from an earlier prototype and cannot be resumed.",
      );
      return;
    }

    setGameState(saved.snapshot);
    setMode(saved.snapshot.configSnapshot.mode);
    setPreset(saved.snapshot.configSnapshot.preset);
    setConfig(saved.snapshot.configSnapshot);
    setSelectedOptionId("");
    setRationale("");
    lastSavedRun.current = runDraftSignature(saved.snapshot, "", "");
    commitRoute({ kind: "run", source: "continue", id: saved.id });
    setStatusMessage("Saved session resumed.");
  }

  async function handleSubmitDecision() {
    if (!gameState || !currentRound || !selectedOptionId) return;

    try {
      const next = submitDecision(gameState, scenarioInPlay, {
        optionId: selectedOptionId,
        rationale,
      });
      setGameState(next);
      setSelectedOptionId("");
      setRationale("");
      setStatusMessage("");

      if (next.phase === "complete") {
        const completedReport = generateExecutiveReport(
          next,
          scenarioInPlay,
        );
        await adapter.saveCompletedRun(
          toStoredSession(next, completedReport),
        );
        await adapter.deleteInProgressSession(next.sessionId);
        setCompletedRuns(await adapter.listCompletedRuns());
        setInProgressSessions(await adapter.listInProgressSessions());
        lastSavedRun.current = runDraftSignature(next, "", "");
        commitRoute({
          kind: "run",
          source: "history",
          id: next.sessionId,
        });
      }
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "The decision could not be submitted.",
      );
    }
  }

  function handleContinue() {
    if (!gameState) return;
    setGameState(continueSimulation(gameState, scenarioInPlay));
    setSelectedOptionId("");
    setRationale("");
    setStatusMessage("");
  }

  /**
   * Storage writes fail on a full device. Reporting success anyway would tell a
   * player their run is safe when it is not, so a failed write replaces the
   * success message with the reason it failed.
   */
  async function withSaveErrors(body: () => Promise<void>) {
    try {
      await body();
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "That change could not be saved.",
      );
    }
  }

  // Phones often close a tab without the unsaved-changes warning, so a run is
  // saved at every step once there is a decision to lose. Runs only opened are
  // not, because each one stores its whole scenario.
  useEffect(() => {
    if (
      !gameState ||
      gameState.phase === "complete" ||
      gameState.decisions.length === 0
    ) {
      return;
    }
    const signature = runDraftSignature(gameState, "", "");
    if (signature === lastSavedRun.current) return;
    void withSaveErrors(async () => {
      await adapter.saveInProgressSession(toStoredSession(gameState));
      lastSavedRun.current = signature;
      setInProgressSessions(await adapter.listInProgressSessions());
    });
  }, [gameState]);

  async function handleSaveProgress() {
    if (!gameState || gameState.phase === "complete") return;
    await withSaveErrors(async () => {
      await adapter.saveInProgressSession(toStoredSession(gameState));
      lastSavedRun.current = runDraftSignature(gameState, "", "");
      setInProgressSessions(await adapter.listInProgressSessions());
      setStatusMessage("Progress saved on this device.");
    });
  }

  async function handleDiscardSession(session: StoredSession) {
    await withSaveErrors(async () => {
      await adapter.deleteInProgressSession(session.id);
      setInProgressSessions(await adapter.listInProgressSessions());
      setStatusMessage(`Discarded the saved ${session.summary.title} run.`);
    });
  }

  async function handleAiReviewsChange(reviews: AiReviewRecord[]) {
    if (!gameState) return;
    await withSaveErrors(async () => {
      await adapter.saveCompletedRunAiReviews(gameState.sessionId, reviews);
      setCompletedRuns(await adapter.listCompletedRuns());
      setStatusMessage(
        reviews.length > aiReviewsForRun.length
          ? "AI review saved with this run."
          : "AI review deleted.",
      );
    });
  }

  async function commitRunImport(runs: CompletedRunRecord[]) {
    await withSaveErrors(async () => {
      const { added, replaced } = await adapter.importCompletedRuns(runs);
      setCompletedRuns(await adapter.listCompletedRuns());
      setStatusMessage(describeRunImport(added, replaced));
    });
  }

  /**
   * A replaced play and its saved reviews cannot be recovered, so an import
   * that would overwrite one stops and asks first. An import that only adds
   * plays takes nothing away and goes straight through.
   */
  async function handleImportRuns(file: File) {
    const result = parseRunExport(await file.text());
    if (!result.ok) {
      setStatusMessage(result.errors.join(" "));
      return;
    }

    const plan = planRunImport(completedRuns, result.runs);
    if (plan.replaced > 0) {
      setPendingImport({ runs: result.runs, plan });
      return;
    }

    await commitRunImport(result.runs);
  }

  async function handleDeleteCompletedRun(run: CompletedRunRecord) {
    await withSaveErrors(async () => {
      await adapter.deleteCompletedRun(run.id);
      setCompletedRuns(await adapter.listCompletedRuns());
      setStatusMessage(`Deleted the previous play for ${run.summary.title}.`);
    });
  }

  function handleNewSimulation() {
    requestRoute({ kind: "home", section: "new" });
  }

  function handleReviewRun(run: CompletedRunRecord) {
    if (!isSimulationState(run.snapshot)) return;
    setGameState(run.snapshot);
    setSelectedOptionId("");
    setRationale("");
    lastSavedRun.current = runDraftSignature(run.snapshot, "", "");
    commitRoute({ kind: "run", source: "history", id: run.id });
    setCounterfactual(null);
    setStatusMessage("Opened a completed run from this device.");
  }

  function handleCounterfactual(
    decisionIndex: number,
    replacementOptionId: string,
  ) {
    if (!gameState || gameState.decisions.length === 0) return;

    setCounterfactual(
      buildCounterfactual(
        scenarioInPlay,
        gameState.configSnapshot,
        gameState.decisions,
        decisionIndex,
        replacementOptionId,
      ),
    );
  }

  async function handleSaveQuestion(question: QuestionRevision) {
    await adapter.saveQuestionRevision(question);
    setCustomQuestions(await adapter.listQuestionRevisions());
  }

  async function handleSaveScenario(design: ScenarioDesign) {
    await adapter.saveScenarioDesign(design);
    setScenarioDesigns(await adapter.listScenarioDesigns());
    if (design.status === "published") {
      setSelectedScenarioId(design.id);
    } else if (selectedScenarioId === design.id) {
      setSelectedScenarioId(design.baseScenarioId);
    }
  }

  async function handleDeleteScenario(design: ScenarioDesign) {
    if (design.status === "published") {
      throw new Error("Make a published scenario inactive before deleting it.");
    }
    if (design.status === "inactive") {
      await adapter.deleteScenarioLineage(design.scenarioId);
    } else {
      await adapter.deleteScenarioDesign(design.id);
    }
    setScenarioDesigns(await adapter.listScenarioDesigns());
    if (selectedScenarioId === design.id) {
      setSelectedScenarioId(design.baseScenarioId);
    }
    if (designerScenarioId === design.id) {
      setDesignerScenarioId(design.baseScenarioId);
    }
  }

  async function handleDeleteQuestion(question: QuestionRevision) {
    if (question.origin !== "custom") {
      throw new Error("Built-in questions cannot be deleted.");
    }
    const key = questionRevisionKey(question);
    const referenced = scenarioDesigns.some((design) =>
      design.questionRefs.some(
        (reference) => questionRevisionKey(reference) === key,
      ),
    );
    if (referenced) {
      throw new Error("Remove this question from every scenario before deleting it.");
    }
    await adapter.deleteQuestionRevision(question.questionId, question.version);
    setCustomQuestions(await adapter.listQuestionRevisions());
  }

  if (route.kind === "help" && !gameState) {
    return (
      <HelpPage
        backLabel={routeBackLabel(helpOrigin)}
        onBack={() => requestRoute(helpOrigin)}
      />
    );
  }

  if (route.kind === "designer" && !gameState) {
    return (
      <ScenarioDesigner
        baseScenario={designerSelection?.baseScenario ?? null}
        baseScenarios={builtInScenarios}
        customQuestions={customQuestions}
        onClose={() => {
          if (requestRoute({ kind: "home", section: "new" })) {
            setDesignerScenarioId(null);
          }
        }}
        onDeleteQuestion={handleDeleteQuestion}
        onDeleteScenario={handleDeleteScenario}
        onSelectScenario={setDesignerScenarioId}
        onOpenHelp={openHelp}
        onSaveQuestion={handleSaveQuestion}
        onSaveScenario={handleSaveScenario}
        onUnsavedChangesChange={setDesignerDirty}
        scenarioDesigns={scenarioDesigns}
        selectedDesignId={designerSelection?.designId ?? null}
      />
    );
  }

  return (
    <main className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className={gameState ? "topbar" : "topbar topbar-home"}>
        <button className="brand" onClick={handleNewSimulation} type="button">
          <svg
            aria-label="AI Transformation Lab logo"
            className="brand-symbol"
            role="img"
            viewBox="0 0 64 64"
          >
            <rect height="60" rx="18" width="60" x="2" y="2" />
            <path className="brand-path" d="M17 45 30 32 47 16" />
            <path className="brand-branch" d="m30 32 17 14" />
            <circle className="brand-node brand-node-start" cx="17" cy="45" r="4" />
            <circle className="brand-node brand-node-primary" cx="47" cy="16" r="5" />
            <circle className="brand-node brand-node-secondary" cx="47" cy="46" r="4" />
          </svg>
          <span>
            <strong>AI Transformation Lab</strong>
            <small>Decision intelligence simulator</small>
          </span>
        </button>
        {gameState ? (
          <div className="header-actions">
            {gameState.phase !== "complete" ? (
              <button className="topbar-action" onClick={() => void handleSaveProgress()} type="button">
                Save Progress
              </button>
            ) : null}
            <button
              className="topbar-action"
              onClick={() => requestRoute(parentRoute(route))}
              type="button"
            >
              {parentRouteLabel(route)}
            </button>
            <span className="mode-pill">
              {gameState.configSnapshot.mode === "learning"
                ? "Learning Mode"
                : "Assessment Mode"}
            </span>
          </div>
        ) : (
          <>
            <div className="header-home-message">
              <p className="eyebrow">Executive decision rehearsal</p>
              <h1 className="compact-home-title header-home-title">
                Practice the decisions before the stakes are real.
              </h1>
              <p className="header-home-copy">
                Rehearse consequential AI transformation decisions in a realistic
                industry or enterprise challenge. Your choices shape value,
                trust, resilience, governance, and risk.
              </p>
            </div>
            <div className="header-home-actions">
              <button
                className="header-designer-button"
                onClick={() => requestRoute({ kind: "designer" })}
                type="button"
              >
                Open Scenario Designer
              </button>
              <button
                className="header-help-button"
                onClick={() => requestRoute({ kind: "help" })}
                type="button"
              >
                How simulation works
              </button>
            </div>
          </>
        )}
      </header>

      {statusMessage ? (
        <StatusNotice
          message={statusMessage}
          onDismiss={() => setStatusMessage("")}
        />
      ) : null}

      {!gameState ? (
        <LandingAndSetup
          completedRuns={completedRuns}
          config={config}
          configErrors={configErrors}
          homeSection={
            route.kind === "home"
              ? route.section
              : route.kind === "run"
                ? route.source
                : "new"
          }
          inProgressSessions={inProgressSessions}
          mode={mode}
          onDiscardSession={(session) => void handleDiscardSession(session)}
          onDeleteCompletedRun={(run) => void handleDeleteCompletedRun(run)}
          onHomeSectionChange={(section) =>
            requestRoute({ kind: "home", section })
          }
          onCancelImport={() => setPendingImport(null)}
          onConfirmImport={() => {
            const runs = pendingImport?.runs ?? [];
            setPendingImport(null);
            void commitRunImport(runs);
          }}
          onImportRuns={(file) => void handleImportRuns(file)}
          onLaunch={handleLaunch}
          pendingImport={pendingImport?.plan ?? null}
          onModeChange={handleModeChange}
          onPresetChange={applyPreset}
          onResume={handleResumeSavedSession}
          onReviewRun={handleReviewRun}
          onThresholdChange={updateThreshold}
          preset={preset}
          scenarios={availableScenarios}
          selectedScenarioId={selectedScenario.id}
          onScenarioChange={setSelectedScenarioId}
          thresholdGuidance={thresholdGuidance}
          thresholdWarnings={thresholdWarnings}
        />
      ) : (
        <div className="workspace">
          <section className="main-stage">
            {gameState.phase === "briefing" ? (
              <Briefing
                scenario={scenarioInPlay}
                state={gameState}
                onBegin={handleBegin}
              />
            ) : null}
            {gameState.phase === "active" && currentRound ? (
              <DecisionRound
                arrivals={gameState.contributionLedger.filter(
                  (effect) =>
                    effect.sourceType === "delayed" &&
                    effect.round === currentRound.sequence,
                )}
                decisions={gameState.decisions}
                scenarioId={gameState.scenarioId}
                budgetRemaining={gameState.resources.budgetRemaining}
                onOptionChange={setSelectedOptionId}
                onRationaleChange={setRationale}
                onSubmit={() => void handleSubmitDecision()}
                rationale={rationale}
                round={currentRound}
                selectedOptionId={selectedOptionId}
                showCoaching={gameState.configSnapshot.hintsEnabled}
              />
            ) : null}
            {gameState.phase === "consequence" && currentRound ? (
              <Consequence
                onContinue={handleContinue}
                round={currentRound}
                showCoaching={gameState.configSnapshot.coachingEnabled}
                state={gameState}
              />
            ) : null}
            {gameState.phase === "complete" && report ? (
              <ExecutiveOutcome
                aiReviews={aiReviewsForRun}
                counterfactual={counterfactual}
                onAiReviewsChange={(reviews) =>
                  void handleAiReviewsChange(reviews)
                }
                onCounterfactual={handleCounterfactual}
                onNewSimulation={handleNewSimulation}
                report={report}
                scenario={scenarioInPlay}
                state={gameState}
              />
            ) : null}
          </section>

          <aside className="side-rail">
            <ProgressPanel state={gameState} />
            {/* The report has its own list, measured over the whole run. */}
            {gameState.phase === "complete" ? null : (
              <ExecutivePanel
                before={
                  gameState.snapshots[
                    Math.max(0, gameState.snapshots.length - 2)
                  ].metrics
                }
                metrics={gameState.metrics}
                scenarioId={gameState.scenarioId}
              />
            )}
          </aside>
        </div>
      )}
    </main>
  );
}

interface LandingAndSetupProps {
  completedRuns: CompletedRunRecord[];
  config: SimulationConfig;
  configErrors: string[];
  homeSection: HomeSection;
  inProgressSessions: StoredSession[];
  mode: GameMode;
  preset: ThresholdPreset;
  scenarios: PlayableScenario[];
  selectedScenarioId: string;
  thresholdGuidance: ThresholdGuidance;
  thresholdWarnings: string[];
  onModeChange: (mode: GameMode) => void;
  onPresetChange: (preset: ThresholdPreset) => void;
  onThresholdChange: (
    key:
      | "successThreshold"
      | "riskLimit"
      | "workforceFloor"
      | "debtLimit"
      | "consequenceSeverity",
    value: number,
  ) => void;
  onLaunch: () => void;
  onDiscardSession: (session: StoredSession) => void;
  onDeleteCompletedRun: (run: CompletedRunRecord) => void;
  onHomeSectionChange: (section: HomeSection) => void;
  onImportRuns: (file: File) => void;
  onCancelImport: () => void;
  onConfirmImport: () => void;
  /** Set while an import is waiting on the player to accept its overwrites. */
  pendingImport: RunImportPlan | null;
  onResume: (session: StoredSession) => void;
  onReviewRun: (run: CompletedRunRecord) => void;
  onScenarioChange: (scenarioId: string) => void;
}

function HomeSectionIcon({
  kind,
}: {
  kind: "forward" | "resume" | "history";
}) {
  return (
    <svg
      aria-hidden="true"
      className="home-section-icon"
      data-icon={kind}
      viewBox="0 0 24 24"
    >
      {kind === "forward" ? (
        <>
          <path d="M4 12h15" />
          <path d="m13 6 6 6-6 6" />
        </>
      ) : null}
      {kind === "resume" ? (
        <>
          <path d="M6.2 7.2A8 8 0 1 1 4 12" />
          <path d="M6 3v4.5H1.5" />
          <path className="filled-icon" d="m10 8 6 4-6 4Z" />
        </>
      ) : null}
      {kind === "history" ? (
        <>
          <path d="M4.7 7.4A8 8 0 1 1 4 13" />
          <path d="M4.8 3.5v4.3H.5" />
          <path d="M12 7.5V12l3 2" />
        </>
      ) : null}
    </svg>
  );
}

function LandingAndSetup({
  completedRuns,
  config,
  configErrors,
  homeSection,
  inProgressSessions,
  mode,
  preset,
  scenarios,
  selectedScenarioId,
  thresholdGuidance,
  thresholdWarnings,
  onModeChange,
  onPresetChange,
  onThresholdChange,
  onLaunch,
  onDiscardSession,
  onDeleteCompletedRun,
  onHomeSectionChange,
  onImportRuns,
  onCancelImport,
  onConfirmImport,
  pendingImport,
  onResume,
  onReviewRun,
  onScenarioChange,
}: LandingAndSetupProps) {
  const [pendingDiscard, setPendingDiscard] = useState<StoredSession | null>(
    null,
  );
  const [pendingHistoryDelete, setPendingHistoryDelete] =
    useState<CompletedRunRecord | null>(null);
  const [scenarioConfirmed, setScenarioConfirmed] = useState(false);
  const [setupReviewed, setSetupReviewed] = useState(false);
  const scenarioSelectRef = useRef<HTMLSelectElement | null>(null);
  const setupSectionRef = useRef<HTMLElement | null>(null);
  const advanceButtonRef = useRef<HTMLButtonElement | null>(null);
  const launchButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (homeSection !== "new") {
      return;
    }
    // Step 1 holds focus until the scenario is confirmed, then step 2 takes it.
    if (scenarioConfirmed) {
      setupSectionRef.current?.focus();
    } else {
      scenarioSelectRef.current?.focus();
    }
  }, [homeSection, scenarioConfirmed]);
  const selectedScenario =
    scenarios.find((scenario) => scenario.id === selectedScenarioId) ??
    scenarios[0];
  const questionCount = selectedScenario.stages.reduce(
    (count, stage, index) =>
      count +
      1 +
      (selectedScenario.roundVariants[stage.id] ??
        selectedScenario.roundVariants[selectedScenario.rounds[index].id] ??
        []).length,
    0,
  );
  const builtInScenarioIds = new Set(
    builtInScenarios.map((scenario) => scenario.id),
  );
  const scenarioGroups = [
    {
      label: "Industry Scenarios",
      scenarios: scenarios.filter(
        (scenario) =>
          builtInScenarioIds.has(scenario.id) &&
          scenario.industry !== "Cross-industry",
      ),
    },
    {
      label: "Core Challenges",
      scenarios: scenarios.filter(
        (scenario) =>
          builtInScenarioIds.has(scenario.id) &&
          scenario.industry === "Cross-industry",
      ),
    },
    {
      label: "Custom Scenarios",
      scenarios: scenarios.filter(
        (scenario) => !builtInScenarioIds.has(scenario.id),
      ),
    },
  ].filter((group) => group.scenarios.length > 0);

  const canLaunch =
    scenarioConfirmed && setupReviewed && configErrors.length === 0;

  useEffect(() => {
    // The launch action sits below both steps, so bring it into view as soon as
    // it becomes the user's next move.
    if (homeSection === "new" && canLaunch) {
      launchButtonRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [canLaunch, homeSection]);

  const launchHint = !scenarioConfirmed
    ? "Choose a scenario and complete step 1 to continue."
    : !setupReviewed
      ? "Complete step 2 to launch."
      : configErrors.length > 0
        ? "Resolve the configuration errors in step 2 to launch."
        : `Ready — ${selectedScenario.title}, ${
            mode === "learning" ? "Learning Mode" : "Assessment Mode"
          }.`;

  return (
    <div className="home-hub">
      <nav aria-label="Home sections" className="home-section-nav">
        <button
          aria-pressed={homeSection === "new"}
          onClick={() => onHomeSectionChange("new")}
          type="button"
        >
          <HomeSectionIcon kind="forward" />
          <span className="home-section-copy">
            <strong>Start New</strong>
            <small>Choose and configure a scenario</small>
          </span>
        </button>
        <button
          aria-pressed={homeSection === "continue"}
          onClick={() => onHomeSectionChange("continue")}
          type="button"
        >
          <HomeSectionIcon kind="resume" />
          <span className="home-section-copy">
            <strong>Continue</strong>
            <small>Resume saved progress</small>
          </span>
          <span className="home-section-count">{inProgressSessions.length}</span>
        </button>
        <button
          aria-pressed={homeSection === "history"}
          onClick={() => onHomeSectionChange("history")}
          type="button"
        >
          <HomeSectionIcon kind="history" />
          <span className="home-section-copy">
            <strong>Previous Plays</strong>
            <small>Review completed runs</small>
          </span>
          <span className="home-section-count">{completedRuns.length}</span>
        </button>
      </nav>
      {homeSection === "new" ? (
        <>
        <div
          className="landing-grid compact-landing-grid"
          data-testid="start-new-layout"
        >
      <section className="hero-panel">
        <section
          aria-labelledby="scenario-picker-title"
          className="scenario-picker"
        >
          <div className="section-heading">
            <span>01</span>
            <div>
              <p className="eyebrow">Scenario library</p>
              <h2 id="scenario-picker-title">Choose your scenario</h2>
            </div>
          </div>

          <label className="designer-field scenario-selector">
            <span>Scenario</span>
            <select
              onChange={(event) => {
                onScenarioChange(event.target.value);
                // A different scenario invalidates both confirmations: step 2
                // was reviewed against the previous scenario's guidance.
                setScenarioConfirmed(false);
                setSetupReviewed(false);
                // Stacked below the breakpoint, Continue to setup can sit off
                // screen once the scenario card fills step 1.
                if (window.innerWidth <= STACKED_LAYOUT_MAX_WIDTH) {
                  advanceButtonRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  });
                }
              }}
              ref={scenarioSelectRef}
              value={selectedScenarioId}
            >
              {scenarioGroups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.scenarios.map((scenario) => (
                    <option key={scenario.id} value={scenario.id}>
                      {scenario.title} ({scenario.industry})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <small>
              Custom scenarios created in the designer appear in their own
              group.
            </small>
          </label>

          <div className="scenario-facts">
            <span>{selectedScenario.stages.length} stages</span>
            <span>{questionCount}-question pool</span>
          </div>
          <div className="scenario-card">
            <div>
              <p className="eyebrow">Selected scenario</p>
              <h2>{selectedScenario.title}</h2>
            </div>
            <span className="industry-tag">{selectedScenario.industry}</span>
            <p>{selectedScenario.summary}</p>
          </div>

          <div className="step-advance">
            <button
              className={
                scenarioConfirmed
                  ? "secondary-button"
                  : "secondary-button is-ready"
              }
              onClick={() => setScenarioConfirmed(true)}
              ref={advanceButtonRef}
              type="button"
            >
              Continue to setup →
            </button>
          </div>
        </section>
      </section>

      <section
        aria-disabled={!scenarioConfirmed}
        aria-labelledby="setup-title"
        className={
          scenarioConfirmed
            ? "setup-card content-sized-setup"
            : "setup-card content-sized-setup is-locked"
        }
        inert={!scenarioConfirmed}
        ref={setupSectionRef}
        tabIndex={-1}
      >
        <div className="section-heading">
          <span>02</span>
          <div>
            <p className="eyebrow">Session setup</p>
            <h2 id="setup-title">Configure your run</h2>
          </div>
        </div>

        <fieldset className="choice-group">
          <legend>Experience mode</legend>
          <label className={mode === "learning" ? "choice active" : "choice"}>
            <input
              checked={mode === "learning"}
              name="mode"
              onChange={() => onModeChange("learning")}
              type="radio"
            />
            <span>
              <strong>Learning Mode</strong>
              <small>Guidance and coaching are visible.</small>
            </span>
          </label>
          <label className={mode === "assessment" ? "choice active" : "choice"}>
            <input
              checked={mode === "assessment"}
              name="mode"
              onChange={() => onModeChange("assessment")}
              type="radio"
            />
            <span>
              <strong>Assessment Mode</strong>
              <small>Guidance is hidden until the final report.</small>
            </span>
          </label>
        </fieldset>

        <fieldset className="preset-group">
          <legend>Threshold preset</legend>
          {(Object.keys(PRESET_COPY) as ThresholdPreset[]).map((key) => (
            <label
              className={preset === key ? "preset active" : "preset"}
              key={key}
            >
              <input
                checked={preset === key}
                name="preset"
                onChange={() => onPresetChange(key)}
                type="radio"
              />
              <strong>{PRESET_COPY[key].title}</strong>
              <small>{PRESET_COPY[key].description}</small>
            </label>
          ))}
        </fieldset>

        <details className="threshold-panel">
          <summary>Customize success thresholds</summary>
          <div className="threshold-grid">
            <ThresholdInput
              description="Overall score required for success."
              label="Success threshold"
              max={100}
              onChange={(value) => onThresholdChange("successThreshold", value)}
              recommended={thresholdGuidance.successThreshold}
              value={config.successThreshold}
            />
            <ThresholdInput
              description="Maximum acceptable enterprise risk."
              label="Risk limit"
              max={100}
              onChange={(value) => onThresholdChange("riskLimit", value)}
              recommended={thresholdGuidance.riskLimit}
              value={config.riskLimit}
            />
            <ThresholdInput
              description="Minimum workforce confidence."
              label="Workforce floor"
              max={100}
              onChange={(value) => onThresholdChange("workforceFloor", value)}
              recommended={thresholdGuidance.workforceFloor}
              value={config.workforceFloor}
            />
            <ThresholdInput
              description="Maximum accumulated transformation debt."
              label="Debt limit"
              max={100}
              onChange={(value) => onThresholdChange("debtLimit", value)}
              recommended={thresholdGuidance.debtLimit}
              value={config.debtLimit}
            />
          </div>
        </details>

        {thresholdWarnings.length > 0 ? (
          <div className="threshold-warnings" role="status">
            <strong>Scenario guidance</strong>
            {thresholdWarnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </div>
        ) : null}

        {configErrors.length > 0 ? (
          <div className="validation-box" role="alert">
            {configErrors.map((error) => (
              <p key={error}>{error}</p>
            ))}
          </div>
        ) : null}

        <div className="setup-confirm">
          <button
            aria-pressed={setupReviewed}
            className="confirm-button"
            onClick={() => setSetupReviewed((reviewed) => !reviewed)}
            type="button"
          >
            <span aria-hidden="true" className="confirm-check">
              ✓
            </span>
            Confirm setup
          </button>
          <p className="setup-confirm-hint">
            {setupReviewed
              ? "Setup confirmed — launch below."
              : "Confirm this configuration to unlock the launch action."}
          </p>
        </div>
      </section>
        </div>
        <div className="launch-footer">
          <button
            aria-describedby="launch-hint"
            className={canLaunch ? "primary-button is-ready" : "primary-button"}
            disabled={!canLaunch}
            onClick={onLaunch}
            ref={launchButtonRef}
            type="button"
          >
            Launch Simulation
          </button>
          <p className="launch-hint" data-testid="launch-hint" id="launch-hint">
            {launchHint}
          </p>
        </div>
        </>
      ) : homeSection === "continue" ? (
        <InProgressPanel
          onDiscard={setPendingDiscard}
          onResume={onResume}
          sessions={inProgressSessions}
        />
      ) : (
        <div className="standalone-history">
          <HistoryPanel
            completedRuns={completedRuns}
            onDeleteRun={setPendingHistoryDelete}
            onImportRuns={onImportRuns}
            onReviewRun={onReviewRun}
          />
        </div>
      )}

      {pendingDiscard ? (
        <div className="confirmation-backdrop">
          <section
            aria-labelledby="discard-run-title"
            aria-modal="true"
            className="confirmation-dialog"
            role="dialog"
          >
            <p className="eyebrow">Remove saved progress</p>
            <h2 id="discard-run-title">Discard in-progress run?</h2>
            <p>
              <strong>{pendingDiscard.summary.title}</strong> will be removed
              from this device and cannot be resumed. Completed play history is
              not affected.
            </p>
            <div className="confirmation-actions">
              <button
                className="secondary-button"
                onClick={() => setPendingDiscard(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="danger-button"
                onClick={() => {
                  onDiscardSession(pendingDiscard);
                  setPendingDiscard(null);
                }}
                type="button"
              >
                Discard Run
              </button>
            </div>
          </section>
        </div>
      ) : null}
      {pendingHistoryDelete ? (
        <div className="confirmation-backdrop">
          <section
            aria-labelledby="delete-previous-play-title"
            aria-modal="true"
            className="confirmation-dialog"
            role="dialog"
          >
            <p className="eyebrow">Permanent action</p>
            <h2 id="delete-previous-play-title">Delete previous play?</h2>
            <p>
              This completed report cannot be recovered from this browser. This
              does not delete its scenario or any shared questions.
            </p>
            <div className="confirmation-actions">
              <button
                className="secondary-button"
                onClick={() => setPendingHistoryDelete(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="danger-button"
                onClick={() => {
                  onDeleteCompletedRun(pendingHistoryDelete);
                  setPendingHistoryDelete(null);
                }}
                type="button"
              >
                Delete Previous Play
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {pendingImport ? (
        <div className="confirmation-backdrop">
          <section
            aria-labelledby="confirm-run-import-title"
            aria-modal="true"
            className="confirmation-dialog"
            role="dialog"
          >
            <p className="eyebrow">Permanent action</p>
            <h2 id="confirm-run-import-title">
              Replace plays already saved here?
            </h2>
            <p>
              This file would replace {pendingImport.replaced}{" "}
              {pendingImport.replaced === 1 ? "play" : "plays"} already on this
              device. The replaced report and any AI reviews kept with it cannot
              be recovered.
            </p>
            <ul className="confirmation-list">
              {pendingImport.replacedTitles.map((title, index) => (
                <li key={`${title}-${index}`}>{title}</li>
              ))}
            </ul>
            {pendingImport.added > 0 ? (
              <p>
                {pendingImport.added} new{" "}
                {pendingImport.added === 1 ? "play" : "plays"} would also be
                added.
              </p>
            ) : null}
            <div className="confirmation-actions">
              <button
                className="secondary-button"
                onClick={onCancelImport}
                type="button"
              >
                Cancel Import
              </button>
              <button
                className="danger-button"
                onClick={onConfirmImport}
                type="button"
              >
                Replace and Import
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function InProgressPanel({
  sessions,
  onResume,
  onDiscard,
}: {
  sessions: StoredSession[];
  onResume: (session: StoredSession) => void;
  onDiscard: (session: StoredSession) => void;
}) {
  return (
    <section
      aria-labelledby="in-progress-title"
      className="run-library-panel"
    >
      <div className="section-heading">
        <span>Saved</span>
        <div>
          <p className="eyebrow">Continue where you left off</p>
          <h1 id="in-progress-title">In-progress runs</h1>
        </div>
      </div>
      <p className="run-library-intro">
        All saved runs are kept on this device and ordered by most recent save.
      </p>
      {sessions.length === 0 ? (
        <p className="empty-state">
          No in-progress runs saved on this device.
        </p>
      ) : (
        <div className="in-progress-grid">
          {sessions.map((session) => (
            <article className="in-progress-card" key={session.id}>
              <div>
                <span className="status-chip draft">In progress</span>
                <h2>{session.summary.title}</h2>
                <p>
                  Stage {session.summary.turn} ·{" "}
                  {session.mode === "learning" ? "Learning" : "Assessment"} mode
                </p>
                <small>
                  Last saved {new Date(session.updatedAt).toLocaleString()}
                </small>
              </div>
              <div className="in-progress-actions">
                <button
                  aria-label={`Continue ${session.summary.title}`}
                  className="primary-button"
                  onClick={() => onResume(session)}
                  type="button"
                >
                  Continue
                </button>
                <button
                  aria-label={`Discard ${session.summary.title}`}
                  className="text-button danger"
                  onClick={() => onDiscard(session)}
                  type="button"
                >
                  Discard
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

interface ThresholdInputProps {
  label: string;
  description: string;
  value: number;
  max: number;
  recommended: { min: number; max: number };
  onChange: (value: number) => void;
}

function ThresholdInput({
  label,
  description,
  value,
  max,
  recommended,
  onChange,
}: ThresholdInputProps) {
  const id = label.toLowerCase().replaceAll(" ", "-");
  return (
    <label className="threshold-input" htmlFor={id}>
      <span>
        <strong>{label}</strong>
        <small>{description}</small>
        <small className="recommended-range">
          Recommended for this scenario: {recommended.min}–{recommended.max}
        </small>
      </span>
      <input
        aria-describedby={`${id}-description`}
        id={id}
        max={max}
        min={0}
        onChange={(event) => onChange(Number(event.target.value))}
        type="number"
        value={value}
      />
      <span className="sr-only" id={`${id}-description`}>
        {description}
      </span>
    </label>
  );
}

function Briefing({
  state,
  scenario,
  onBegin,
}: {
  state: SimulationState;
  scenario: PlayableScenario;
  onBegin: () => void;
}) {
  return (
    <article className="briefing-card reveal">
      <p className="eyebrow">Confidential executive briefing</p>
      <h1>Your mandate</h1>
      <p className="briefing-lead">{scenario.mandate}</p>
      <div className="briefing-stats">
        <div>
          <span>Investment envelope</span>
          <strong>{formatMoney(scenario.startingCapital)}</strong>
        </div>
        <div>
          <span>Decision stages</span>
          <strong>{scenario.stages.length}</strong>
        </div>
        <div>
          <span>Mode</span>
          <strong>
            {state.configSnapshot.mode === "learning"
              ? "Learning"
              : "Assessment"}
          </strong>
        </div>
      </div>
      <p className="briefing-note">
        You have {formatMoney(scenario.startingCapital)} to spend on these{" "}
        {scenario.stages.length} decisions. Spend heavily early and some later
        options will be out of reach.
        Use this to practice and discuss decisions. Scores reflect this model&apos;s
        assumptions. They are not forecasts, and not a validated assessment of a
        leader.
      </p>
      <p className="briefing-note">
        <strong>Randomized question mix.</strong> This run&apos;s{" "}
        {scenario.stages.length === 6
          ? "six"
          : scenario.stages.length === 5
            ? "five"
            : scenario.stages.length}{" "}
        questions are saved with your progress and remain reproducible. Your run
        saves on this device after each decision.
      </p>
      <div className="constraint-list">
        <h2>Known constraints</h2>
        <ul>
          {scenario.constraints.map((constraint) => (
            <li key={constraint}>{constraint}</li>
          ))}
        </ul>
      </div>
      <button className="primary-button" onClick={onBegin} type="button">
        Enter Command Center
      </button>
    </article>
  );
}

/** Delayed effects that landed as this stage opened, tied to their cause. */
function Arrivals({
  effects,
  decisions,
}: {
  effects: SimulationState["contributionLedger"];
  decisions: SimulationState["decisions"];
}) {
  if (effects.length === 0) return null;
  const sources = [...new Set(effects.map((effect) => effect.sourceId))];

  return (
    <section className="learning-note" aria-label="Arriving from earlier decisions">
      {sources.map((sourceId) => {
        const landed = effects.filter((effect) => effect.sourceId === sourceId);
        const cause = decisions.find((item) => item.optionId === sourceId);
        return (
          <div key={sourceId}>
            <span>Because you chose “{cause?.optionTitle}”</span>
            <p>
              {landed[0].label.replace(/\.$/, "")}.{" "}
              {landed
                .map((effect) => {
                  const metric = METRIC_DETAILS.find(
                    (detail) => detail.key === effect.metric,
                  );
                  return `${metric?.label} ${effect.delta > 0 ? "+" : ""}${effect.delta}`;
                })
                .join(", ")}
            </p>
          </div>
        );
      })}
    </section>
  );
}

interface DecisionRoundProps {
  round: ScenarioRound;
  selectedOptionId: string;
  rationale: string;
  showCoaching: boolean;
  arrivals: SimulationState["contributionLedger"];
  decisions: SimulationState["decisions"];
  scenarioId: string;
  budgetRemaining: number;
  onOptionChange: (optionId: string) => void;
  onRationaleChange: (rationale: string) => void;
  onSubmit: () => void;
}

function DecisionRound({
  round,
  selectedOptionId,
  rationale,
  showCoaching,
  arrivals,
  decisions,
  scenarioId,
  budgetRemaining,
  onOptionChange,
  onRationaleChange,
  onSubmit,
}: DecisionRoundProps) {
  const open = openOptions(round, budgetRemaining);
  return (
    <article className="decision-layout reveal">
      <header className="round-header">
        <p className="eyebrow">Stage {round.sequence} · {round.stakeholder}</p>
        <h1>{round.title}</h1>
        <p>{round.briefing}</p>
        <div className="tension-line">
          <span>Strategic tension</span>
          <strong>{round.tension}</strong>
        </div>
      </header>

      <Arrivals effects={arrivals} decisions={decisions} />

      {round.memory ? (
        <MemoryNote memory={round.memory} scenarioId={scenarioId} />
      ) : null}

      <section className="evidence-section" aria-labelledby="evidence-title">
        <div className="section-heading compact">
          <span>Evidence</span>
          <h2 id="evidence-title">What you know</h2>
        </div>
        <div className="evidence-grid">
          {round.evidence.map((item) => (
            <details className="evidence-card" key={item.id}>
              <summary>
                <span className="evidence-type">{item.type}</span>
                <strong>{item.title}</strong>
                <small>{item.summary}</small>
              </summary>
              <p>{item.detail}</p>
            </details>
          ))}
        </div>
      </section>

      {showCoaching ? (
        <aside className="coach-card">
          <span>Coach&apos;s lens</span>
          <p>
            Look for the option that connects near-term evidence to the
            capabilities and trust needed for repeatable scale.
          </p>
        </aside>
      ) : null}

      <fieldset className="option-list">
        <legend>{round.decision}</legend>
        {round.options.map((option, index) => (
          <label
            className={`option-card${
              selectedOptionId === option.id ? " selected" : ""
            }${open.includes(option) ? "" : " over-budget"}`}
            key={option.id}
          >
            <input
              checked={selectedOptionId === option.id}
              disabled={!open.includes(option)}
              name={`round-${round.id}`}
              onChange={() => onOptionChange(option.id)}
              type="radio"
            />
            <span className="option-index">0{index + 1}</span>
            <span className="option-copy">
              <strong>{option.title}</strong>
              <span>{option.summary}</span>
              <small>
                {formatMoney(option.budgetCost)} · {option.tradeoff}
              </small>
              {open.includes(option) ? (
                option.budgetCost > budgetRemaining ? (
                  <em>
                    Nothing here fits the {formatMoney(budgetRemaining)} you have
                    left, so this one stays open and takes all of it.
                  </em>
                ) : null
              ) : (
                <em>
                  Over budget: you have {formatMoney(budgetRemaining)} left.
                </em>
              )}
            </span>
          </label>
        ))}
      </fieldset>

      <section className="rationale-card">
        <label htmlFor="decision-rationale">
          <strong>Decision rationale</strong>
          <small>
            Capture the assumption and tradeoff behind your choice. Minimum 12
            characters.
          </small>
        </label>
        <textarea
          id="decision-rationale"
          onChange={(event) => onRationaleChange(event.target.value)}
          placeholder="We chose this because…"
          rows={4}
          value={rationale}
        />
        <button
          className="primary-button"
          disabled={!selectedOptionId || rationale.trim().length < 12}
          onClick={onSubmit}
          type="button"
        >
          Submit Decision
        </button>
      </section>
    </article>
  );
}

function DateReply({ decision }: { decision?: DecisionRecord }) {
  if (!decision?.reply) return null;
  return (
    <section className="date-reply">
      <h2>The answer</h2>
      <p>{decision.reply}</p>
    </section>
  );
}

function Consequence({
  state,
  round,
  showCoaching,
  onContinue,
}: {
  state: SimulationState;
  round: ScenarioRound;
  showCoaching: boolean;
  onContinue: () => void;
}) {
  const consequence = state.lastConsequence;
  if (!consequence) return null;
  const realCase = caseFor(state.scenarioId, state.currentRoundIndex, round.id);

  return (
    <article className="consequence-card reveal">
      <p className="eyebrow">Decision registered</p>
      <h1>{consequence.optionTitle}</h1>
      <DateReply decision={state.decisions[state.decisions.length - 1]} />
      <ExecutiveReactions
        decision={state.decisions[state.decisions.length - 1]}
        scenarioId={state.scenarioId}
      />

      <section>
        <h2>What changed</h2>
        <div className="effect-grid">
          {netEffects(consequence.appliedEffects).map((effect) => {
            const metric = METRIC_DETAILS.find(
              (detail) => detail.key === effect.metric,
            );
            // Risk and debt are inverted: a rise is the unfavorable direction.
            const unfavorable = metric?.inverse ? effect.delta > 0 : effect.delta < 0;
            return (
              <div
                className={unfavorable ? "effect negative" : "effect positive"}
                key={effect.metric}
              >
                <span>{metric?.label}</span>
                <strong>
                  {effect.delta >= 0 ? "+" : ""}
                  {effect.delta}
                </strong>
              </div>
            );
          })}
        </div>
      </section>

      {showCoaching ? (
        <aside className="learning-note">
          <span>Learning coach · {consequence.framework}</span>
          <p>{consequence.coaching}</p>
        </aside>
      ) : (
        <p className="assessment-note">
          Detailed coaching is withheld until the final assessment report.
        </p>
      )}

      {showCoaching && realCase ? <RealCaseNote item={realCase} /> : null}

      <button className="primary-button" onClick={onContinue} type="button">
        Continue to Stage {round.sequence + 1}
      </button>
    </article>
  );
}

function MetricInformation({ metric }: { metric: MetricDetail }) {
  const [open, setOpen] = useState(false);
  const tooltipId = `metric-information-${metric.key}`;

  return (
    <span className="metric-information">
      <button
        aria-controls={tooltipId}
        aria-expanded={open}
        aria-label={`${metric.label} metric information`}
        className="metric-information-button"
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        type="button"
      >
        i
      </button>
      {open ? (
        <span
          aria-label={`${metric.label} explanation`}
          className="metric-information-popover"
          id={tooltipId}
          role="tooltip"
        >
          <strong>{metric.label}</strong>
          <span>{metric.description}</span>
          <b>How it is measured</b>
          <span>{metric.measurement}</span>
          <span className="metric-interpretation">
            <span>
              <b>High</b>
              <span>{metric.highMeaning}</span>
            </span>
            <span>
              <b>Low</b>
              <span>{metric.lowMeaning}</span>
            </span>
          </span>
          <small>
            {metric.inverse ? "Lower is healthier." : "Higher is healthier."}
          </small>
        </span>
      ) : null}
    </span>
  );
}

function ProgressPanel({ state }: { state: SimulationState }) {
  const score = calculateOverallScore(
    state.metrics,
    state.scenarioSnapshot.scoringWeights,
  );
  return (
    <section className="progress-panel" aria-label="Simulation progress">
      <div className="round-progress">
        <div>
          <span>Progress</span>
          <strong>{`Stage ${Math.min(
            state.currentRoundIndex + 1,
            state.maxRounds,
          )} of ${state.maxRounds}`}</strong>
        </div>
        <div>
          <span>Readiness</span>
          <strong>{score}</strong>
        </div>
        <div>
          <span>Budget</span>
          <strong>{formatMoney(state.resources.budgetRemaining)}</strong>
        </div>
      </div>
      <div className="metric-stack">
        {METRIC_DETAILS.map((metric) => {
          const value = state.metrics[metric.key];
          const tone =
            metric.inverse && value > 65
              ? "danger"
              : !metric.inverse && value < 35
                ? "danger"
                : "steady";
          return (
            <div className="metric-row" key={metric.key}>
              <div>
                <span className="metric-label">
                  <span>{metric.shortLabel}</span>
                  <MetricInformation metric={metric} />
                </span>
                <strong className={tone}>{value}</strong>
              </div>
              <div
                aria-label={`${metric.label}: ${value} out of 100`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={value}
                className={`metric-track${metric.inverse ? " inverse" : ""}`}
                role="progressbar"
              >
                <span style={{ width: `${value}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <p className="simulated-label">All values are simulated.</p>
    </section>
  );
}

/**
 * Hands a completed play to the operating system as a downloadable file. Kept
 * next to its only caller because it is a few lines of DOM plumbing, not a
 * capability the rest of the app shares.
 */
function downloadJsonFile(filename: string, text: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function exportRunsToFile(runs: CompletedRunRecord[]) {
  const exportedAt = new Date().toISOString();
  downloadJsonFile(
    runExportFilename(runs, { exportedAt }),
    serializeRunExport(runs, { exportedAt }),
  );
}

function HistoryPanel({
  completedRuns,
  onDeleteRun,
  onImportRuns,
  onReviewRun,
}: {
  completedRuns: CompletedRunRecord[];
  onDeleteRun: (run: CompletedRunRecord) => void;
  onImportRuns: (file: File) => void;
  onReviewRun: (run: CompletedRunRecord) => void;
}) {
  return (
    <aside aria-label="Previous Plays" className="history-panel">
      <div className="section-heading compact history-heading">
        <div>
          <span>Archive</span>
          <h2>Previous Plays</h2>
        </div>
        <div className="history-transfer">
          {completedRuns.length > 0 ? (
            <button
              className="history-transfer-button"
              onClick={() => exportRunsToFile(completedRuns)}
              type="button"
            >
              Export All ({completedRuns.length})
            </button>
          ) : null}
          <label className="history-transfer-button">
            <span>Import Play</span>
            <input
              accept="application/json,.json"
              aria-label="Import a play file"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                // Clearing the input lets the same file be picked again after a
                // rejected import is corrected.
                event.target.value = "";
                if (file) onImportRuns(file);
              }}
              type="file"
            />
          </label>
        </div>
      </div>
      {completedRuns.length === 0 ? (
        <p className="empty-state">Completed runs will appear here on this device.</p>
      ) : (
        <ul>
          {completedRuns.map((run) => (
            <li key={run.id}>
              <button
                aria-label={`Review previous play ${run.summary.title}`}
                onClick={() => onReviewRun(run)}
                type="button"
              >
                <span>
                  <strong>{run.summary.title}</strong>
                  <small>
                    {run.mode === "learning" ? "Learning" : "Assessment"} ·{" "}
                    {new Date(run.updatedAt).toLocaleDateString()}
                  </small>
                </span>
                <span className="history-score">
                  {run.summary.score ?? "—"}
                  <small>Completed</small>
                </span>
              </button>
              <button
                aria-label={`Export previous play ${run.summary.title}`}
                className="history-export"
                onClick={() => exportRunsToFile([run])}
                type="button"
              >
                Export
              </button>
              <button
                aria-label={`Delete previous play ${run.summary.title}`}
                className="history-delete"
                onClick={() => onDeleteRun(run)}
                type="button"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

function ExecutiveOutcome({
  state,
  report,
  scenario,
  counterfactual,
  aiReviews,
  onAiReviewsChange,
  onCounterfactual,
  onNewSimulation,
}: {
  state: SimulationState;
  report: ExecutiveReport;
  scenario: PlayableScenario;
  counterfactual: CounterfactualResult | null;
  aiReviews: AiReviewRecord[];
  onAiReviewsChange: (reviews: AiReviewRecord[]) => void;
  onCounterfactual: (
    decisionIndex: number,
    replacementOptionId: string,
  ) => void;
  onNewSimulation: () => void;
}) {
  const [activeTab, setActiveTab] = useState<"outcome" | "ai-review">(
    "outcome",
  );

  return (
    <article className="report reveal">
      <header className="report-hero">
        <div>
          <p className="eyebrow">Board-ready executive summary</p>
          <h1>Executive outcome</h1>
          <p>{report.outcomeBand}</p>
        </div>
        <div className="score-orbit">
          <strong>{report.overallScore}</strong>
          <span>readiness</span>
        </div>
      </header>

      <div
        aria-label="Executive outcome views"
        className="outcome-tabs"
        role="tablist"
      >
        <button
          aria-controls="outcome-tabpanel"
          aria-selected={activeTab === "outcome"}
          className={activeTab === "outcome" ? "outcome-tab active" : "outcome-tab"}
          id="outcome-tab"
          onClick={() => setActiveTab("outcome")}
          role="tab"
          type="button"
        >
          Executive outcome
        </button>
        <button
          aria-controls="ai-review-tabpanel"
          aria-selected={activeTab === "ai-review"}
          className={
            activeTab === "ai-review" ? "outcome-tab active" : "outcome-tab"
          }
          id="ai-review-tab"
          onClick={() => setActiveTab("ai-review")}
          role="tab"
          type="button"
        >
          AI review
          {aiReviews.length > 0 ? (
            <span className="outcome-tab-count">{aiReviews.length}</span>
          ) : null}
        </button>
      </div>

      {activeTab === "ai-review" ? (
        <div
          aria-labelledby="ai-review-tab"
          id="ai-review-tabpanel"
          role="tabpanel"
        >
          <AiReviewPanel
            counterfactual={counterfactual}
            onReviewsChange={onAiReviewsChange}
            report={report}
            reviews={aiReviews}
            scenario={scenario}
            state={state}
          />
        </div>
      ) : (
        <OutcomeReport
          counterfactual={counterfactual}
          onCounterfactual={onCounterfactual}
          report={report}
          scenario={scenario}
          state={state}
        />
      )}

      <footer className="report-actions">
        <button className="primary-button" onClick={() => window.print()} type="button">
          Print / Save PDF
        </button>
        <button className="secondary-button" onClick={onNewSimulation} type="button">
          Start a New Simulation
        </button>
      </footer>
    </article>
  );
}

function OutcomeReport({
  state,
  report,
  scenario,
  counterfactual,
  onCounterfactual,
}: {
  state: SimulationState;
  report: ExecutiveReport;
  scenario: PlayableScenario;
  counterfactual: CounterfactualResult | null;
  onCounterfactual: (
    decisionIndex: number,
    replacementOptionId: string,
  ) => void;
}) {
  const [decisionIndex, setDecisionIndex] = useState(0);
  const [replacementOptionId, setReplacementOptionId] = useState("");
  const originalDecision = state.decisions[decisionIndex];
  const comparisonRound = resolveScenarioRound(scenario, state, decisionIndex);
  const alternatives = comparisonRound.options.filter(
    (option) => option.id !== originalDecision.optionId,
  );
  const replacement =
    alternatives.find((option) => option.id === replacementOptionId) ??
    alternatives[0];
  const shortStage = replacement
    ? stageShortOfBudget(scenario, state, decisionIndex, replacement.id)
    : null;
  const displayedCounterfactual =
    counterfactual?.changedDecision.round === originalDecision.roundSequence &&
    counterfactual.changedDecision.replacementOptionId === replacement?.id
      ? counterfactual
      : null;
  const insights = useMemo(
    () => buildRunInsights(state, scenario, report),
    [state, scenario, report],
  );
  const trajectory = useMemo(
    () => buildTrajectory(state, scenario),
    [state, scenario],
  );
  const replayTrajectory = useMemo(
    () =>
      displayedCounterfactual
        ? buildTrajectory(displayedCounterfactual.alternateState, scenario)
        : null,
    [displayedCounterfactual, scenario],
  );

  return (
    <div aria-labelledby="outcome-tab" id="outcome-tabpanel" role="tabpanel">
      <section className="trajectory-banner">
        <span>Transformation trajectory</span>
        <strong>{report.trajectory}</strong>
        <small>Simulated outcome based on this run&apos;s decisions.</small>
      </section>

      <section className="goal-attainment">
        <div className="section-heading compact">
          <span>Targets</span>
          <h2>Goal attainment</h2>
        </div>
        <p className="goal-attainment-summary">
          <strong>
            {report.goalAttainment.metCount} of {report.goalAttainment.total} goals met
          </strong>
          <span>
            {report.goalAttainment.allMet
              ? "All configured success criteria were achieved."
              : "Review the missed targets before scaling further."}
          </span>
        </p>
        <div className="goal-grid">
          {report.goalAttainment.goals.map((goal) => (
            <article
              className={goal.met ? "goal-card met" : "goal-card missed"}
              key={goal.id}
            >
              <span>{goal.label}</span>
              <strong>
                {goal.actual} / {goal.target}
              </strong>
              <small>
                {goal.met ? "Met" : "Missed"} ·{" "}
                {goal.comparison === "minimum" ? "minimum" : "maximum"} target
              </small>
            </article>
          ))}
        </div>
      </section>

      <ReadinessChart
        goal={state.configSnapshot.successThreshold}
        replay={replayTrajectory}
        trajectory={trajectory}
      />

      <section className="board-scorecard">
        <div className="section-heading compact">
          <span>Dashboard</span>
          <h2>Enterprise scorecard</h2>
        </div>
        <div className="scorecard-grid">
          {METRIC_DETAILS.map((metric) => {
            const current = state.metrics[metric.key];
            const starting = scenario.startingMetrics[metric.key];
            const delta = current - starting;
            const better = metric.inverse ? delta < 0 : delta > 0;
            return (
              <div className="scorecard-item" key={metric.key}>
                <span>{metric.label}</span>
                <strong>{current}</strong>
                <small className={delta === 0 ? "" : better ? "up" : "down"}>
                  {delta >= 0 ? "+" : ""}
                  {delta} from start
                  {delta === 0 ? "" : better ? ", better" : ", worse"}
                </small>
                <Sparkline
                  replay={replayTrajectory?.points.map(
                    (point) => point.metrics[metric.key],
                  )}
                  values={trajectory.points.map(
                    (point) => point.metrics[metric.key],
                  )}
                />
              </div>
            );
          })}
        </div>
      </section>

      <DateReply decision={state.decisions[state.decisions.length - 1]} />

      <ExecutiveVerdicts
        final={state.metrics}
        lastDecision={state.decisions[state.decisions.length - 1]}
        scenarioId={state.scenarioId}
        start={state.snapshots[0].metrics}
      />

      <div className="report-columns">
        <section>
          <h2>Strengths</h2>
          <ul className="insight-list">
            {insights.strengths.map((strength) => (
              <li key={strength}>{strength}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Watchouts</h2>
          <ul className="insight-list watchouts">
            {insights.watchouts.map((watchout) => (
              <li key={watchout}>{watchout}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="action-plan">
        <div className="section-heading compact">
          <span>Monday morning</span>
          <h2>30–60–90 action plan</h2>
        </div>
        <div className="action-grid">
          <div>
            <span>30-day priority</span>
            <p>{insights.actionPlan.thirty}</p>
          </div>
          <div>
            <span>60-day priority</span>
            <p>{insights.actionPlan.sixty}</p>
          </div>
          <div>
            <span>90-day priority</span>
            <p>{insights.actionPlan.ninety}</p>
          </div>
        </div>
      </section>

      <section className="decision-evidence">
        <div className="section-heading compact">
          <span>Traceability</span>
          <h2>Decision evidence</h2>
        </div>
        <ol>
          {report.criticalMoments.map((moment) => (
            <li key={moment.evidence.roundId}>
              <span>0{moment.round}</span>
              <div>
                <strong>{moment.evidence.optionTitle}</strong>
                <p>{moment.insight}</p>
                <blockquote>“{moment.evidence.rationale}”</blockquote>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="reflection-section">
        <h2>Executive reflection</h2>
        {insights.reflectionQuestions.map((question) => (
          <p key={question}>{question}</p>
        ))}
      </section>

      <RealCaseList
        items={casesIn(
          state.scenarioId,
          state.decisions.map((decision) => decision.roundId),
        )}
      />

      <section className="counterfactual-card">
        <div className="counterfactual-intro">
          <p className="eyebrow">Transformation digital twin</p>
          <h2>Compare one decision</h2>
          <p>
            Test one alternate choice while preserving your completed run.
          </p>
        </div>
        <div className="counterfactual-controls">
          <label>
            <span>Decision to reconsider</span>
            <select
              onChange={(event) => {
                setDecisionIndex(Number(event.target.value));
                setReplacementOptionId("");
              }}
              value={decisionIndex}
            >
              {state.decisions.map((decision, index) => (
                <option key={decision.roundId} value={index}>
                  Stage {decision.roundSequence}: {decision.optionTitle}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Alternate choice</span>
            <select
              onChange={(event) => setReplacementOptionId(event.target.value)}
              value={replacement?.id ?? ""}
            >
              {alternatives.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.title}
                </option>
              ))}
            </select>
          </label>
          <button
            className="secondary-button"
            disabled={!replacement || shortStage !== null}
            onClick={() =>
              replacement && onCounterfactual(decisionIndex, replacement.id)
            }
            type="button"
          >
            Run Controlled Comparison
          </button>
        </div>
        {shortStage !== null ? (
          <p role="status">
            {shortStage === originalDecision.roundSequence
              ? `This choice was over budget at stage ${shortStage}, so the path was never open.`
              : `This choice would have left too little for stage ${shortStage}, so the rest of your run could not have happened.`}
          </p>
        ) : null}
        <p className="counterfactual-assumption">
          <strong>Controlled comparison:</strong> The same questions and
          all other decisions are held constant. Immediate, delayed, and
          interaction effects are recalculated. This is not a branching replay.
        </p>
        {displayedCounterfactual ? (
          <div
            aria-label="Controlled comparison result"
            className="counterfactual-result"
            role="region"
          >
            <button
              className="chart-jump"
              onClick={() =>
                document
                  .getElementById("readiness-chart")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              type="button"
            >
              See this replay on the readiness chart
            </button>
            <div className="counterfactual-score">
              <span>Readiness difference</span>
              <strong
                className={
                  displayedCounterfactual.alternateScore <
                  displayedCounterfactual.originalScore
                    ? "lower"
                    : ""
                }
              >
                {displayedCounterfactual.alternateScore -
                  displayedCounterfactual.originalScore >=
                0
                  ? "+"
                  : ""}
                {displayedCounterfactual.alternateScore -
                  displayedCounterfactual.originalScore}
              </strong>
              <small>
                Alternate score {displayedCounterfactual.alternateScore} versus
                original {displayedCounterfactual.originalScore}
              </small>
            </div>
            <div className="counterfactual-choices">
              <div>
                <span>Original choice</span>
                <strong>{originalDecision.optionTitle}</strong>
              </div>
              <div>
                <span>Alternate choice</span>
                <strong>
                  {
                    displayedCounterfactual.alternateState.decisions[
                      decisionIndex
                    ]?.optionTitle
                  }
                </strong>
              </div>
            </div>
            <div className="counterfactual-metrics">
              {METRIC_DETAILS.map((metric) => {
                const delta = displayedCounterfactual.metricDeltas[metric.key];
                const favorable = metric.inverse ? delta < 0 : delta > 0;
                return (
                  <div key={metric.key}>
                    <span>{metric.shortLabel}</span>
                    <strong
                      className={
                        delta === 0
                          ? ""
                          : favorable
                            ? "favorable"
                            : "unfavorable"
                      }
                    >
                      {delta > 0 ? "+" : ""}
                      {delta}
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
