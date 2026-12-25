import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createLocalStorageAdapter,
  STORAGE_KEYS,
  StorageWriteError,
  type CompletedRunRecord,
  type StoredSession,
} from "../local-storage-adapter";
import {
  buildBuiltInQuestionLibrary,
  cloneQuestion,
  createNextQuestionVersion,
  createScenarioDesign,
  publishQuestion,
  publishScenarioDesign,
} from "../scenario-designer";
import { siliconHorizonScenario } from "../scenario";

const activeSession: StoredSession = {
  id: "session-1",
  scenarioId: "silicon-horizon",
  scenarioVersion: "1.0.0",
  mode: "learning",
  createdAt: "2026-07-25T17:00:00.000Z",
  updatedAt: "2026-07-25T17:00:00.000Z",
  seed: "seed-001",
  summary: {
    title: "Silicon Horizon",
    turn: 3,
    capital: 470_000,
    outcome: "in-progress",
  },
  snapshot: {
    turn: 3,
  },
};

const completedRun: CompletedRunRecord = {
  id: "run-1",
  scenarioId: "silicon-horizon",
  scenarioVersion: "1.0.0",
  mode: "assessment",
  createdAt: "2026-07-25T18:00:00.000Z",
  updatedAt: "2026-07-25T18:30:00.000Z",
  seed: "seed-002",
  summary: {
    title: "Silicon Horizon",
    turn: 36,
    capital: 630_000,
    outcome: "win",
  },
  snapshot: {
    turn: 36,
  },
};

describe("localStorage adapter", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("saves and reloads the active session for resume later", async () => {
    const adapter = createLocalStorageAdapter();

    await adapter.saveActiveSession(activeSession);

    await expect(adapter.loadActiveSession()).resolves.toEqual(activeSession);
    expect(localStorage.getItem(STORAGE_KEYS.activeSession)).not.toBeNull();
  });

  it("stores completed runs so previous play history can be listed", async () => {
    const adapter = createLocalStorageAdapter();

    await adapter.saveCompletedRun(completedRun);

    await expect(adapter.listCompletedRuns()).resolves.toEqual([completedRun]);
  });

  it("updates an existing completed run instead of duplicating its history entry", async () => {
    const adapter = createLocalStorageAdapter();
    const updatedRun = {
      ...completedRun,
      summary: {
        ...completedRun.summary,
        capital: 700_000,
      },
    };

    await adapter.saveCompletedRun(completedRun);
    await adapter.saveCompletedRun(updatedRun);

    await expect(adapter.listCompletedRuns()).resolves.toEqual([updatedRun]);
  });

  it("attaches AI reviews to a completed run without touching the rest of it", async () => {
    const adapter = createLocalStorageAdapter();
    const otherRun = { ...completedRun, id: "run-2" };
    await adapter.saveCompletedRun(completedRun);
    await adapter.saveCompletedRun(otherRun);
    const reviews = [
      {
        id: "review-1",
        source: "Claude",
        response: "## Strengths\nDisciplined sequencing.",
        savedAt: "2026-07-26T09:00:00.000Z",
      },
    ];

    await adapter.saveCompletedRunAiReviews(completedRun.id, reviews);

    const stored = await adapter.listCompletedRuns();
    expect(stored.find((run) => run.id === completedRun.id)).toEqual({
      ...completedRun,
      aiReviews: reviews,
    });
    expect(stored.find((run) => run.id === otherRun.id)).toEqual(otherRun);
  });

  it("ignores AI reviews saved against a run that is no longer in history", async () => {
    const adapter = createLocalStorageAdapter();
    await adapter.saveCompletedRun(completedRun);

    await adapter.saveCompletedRunAiReviews("run-missing", [
      {
        id: "review-1",
        source: "Gemini",
        response: "Orphaned review.",
        savedAt: "2026-07-26T09:00:00.000Z",
      },
    ]);

    await expect(adapter.listCompletedRuns()).resolves.toEqual([completedRun]);
  });

  it("reads completed runs saved before AI reviews existed", async () => {
    const adapter = createLocalStorageAdapter();
    localStorage.setItem(
      STORAGE_KEYS.completedRuns,
      JSON.stringify({ version: 1, value: [completedRun] }),
    );

    const [stored] = await adapter.listCompletedRuns();
    expect(stored.aiReviews).toBeUndefined();
  });

  it("imports a completed run that is not on this device", async () => {
    const adapter = createLocalStorageAdapter();
    await adapter.saveCompletedRun(completedRun);
    const imported = { ...completedRun, id: "run-imported" };

    const result = await adapter.importCompletedRuns([imported]);

    expect(result).toEqual({ added: 1, replaced: 0 });
    const stored = await adapter.listCompletedRuns();
    expect(stored.map((run) => run.id)).toEqual(["run-imported", "run-1"]);
  });

  it("merges AI reviews when importing a run already held on this device", async () => {
    const adapter = createLocalStorageAdapter();
    const localReview = {
      id: "review-local",
      source: "Claude",
      response: "Kept locally.",
      savedAt: "2026-07-20T09:00:00.000Z",
    };
    const importedReview = {
      id: "review-imported",
      source: "Gemini",
      response: "Arrived in the file.",
      savedAt: "2026-07-25T09:00:00.000Z",
    };
    await adapter.saveCompletedRun({ ...completedRun, aiReviews: [localReview] });

    const result = await adapter.importCompletedRuns([
      { ...completedRun, aiReviews: [importedReview] },
    ]);

    expect(result).toEqual({ added: 0, replaced: 1 });
    const [stored] = await adapter.listCompletedRuns();
    // The review that arrived in the file is flagged as imported; the one this
    // device already held keeps its own provenance.
    expect(stored.aiReviews).toEqual([
      { ...importedReview, imported: true },
      localReview,
    ]);
  });

  it("deletes only the selected completed run", async () => {
    const adapter = createLocalStorageAdapter();
    const otherRun = { ...completedRun, id: "run-2" };
    await adapter.saveCompletedRun(completedRun);
    await adapter.saveCompletedRun(otherRun);

    await adapter.deleteCompletedRun(completedRun.id);

    await expect(adapter.listCompletedRuns()).resolves.toEqual([otherRun]);
  });

  it("clears the active session after a run is archived", async () => {
    const adapter = createLocalStorageAdapter() as ReturnType<
      typeof createLocalStorageAdapter
    > & {
      clearActiveSession: () => Promise<void>;
    };
    await adapter.saveActiveSession(activeSession);

    await adapter.clearActiveSession();

    await expect(adapter.loadActiveSession()).resolves.toBeNull();
  });

  it("keeps every in-progress session ordered by most recent update", async () => {
    const adapter = createLocalStorageAdapter();
    const oldest = {
      ...activeSession,
      id: "session-oldest",
      updatedAt: "2026-07-25T16:00:00.000Z",
    };
    const middle = {
      ...activeSession,
      id: "session-middle",
      updatedAt: "2026-07-25T17:00:00.000Z",
    };
    const newest = {
      ...activeSession,
      id: "session-newest",
      updatedAt: "2026-07-25T18:00:00.000Z",
    };

    await adapter.saveInProgressSession(oldest);
    await adapter.saveInProgressSession(newest);
    await adapter.saveInProgressSession(middle);

    await expect(adapter.listInProgressSessions()).resolves.toEqual([
      newest,
      middle,
      oldest,
    ]);
  });

  it("includes the legacy active save in the in-progress list", async () => {
    const adapter = createLocalStorageAdapter();

    await adapter.saveActiveSession(activeSession);

    await expect(adapter.listInProgressSessions()).resolves.toEqual([
      activeSession,
    ]);
  });

  it("discards one in-progress session from both current and legacy storage", async () => {
    const adapter = createLocalStorageAdapter();
    const other = {
      ...activeSession,
      id: "session-other",
      updatedAt: "2026-07-25T18:00:00.000Z",
    };

    await adapter.saveInProgressSession(activeSession);
    await adapter.saveInProgressSession(other);
    await adapter.deleteInProgressSession(activeSession.id);

    await expect(adapter.listInProgressSessions()).resolves.toEqual([other]);
    await expect(adapter.loadActiveSession()).resolves.toEqual(other);
  });

  it("returns a safe fallback when stored browser data is malformed", async () => {
    const adapter = createLocalStorageAdapter();
    localStorage.setItem(STORAGE_KEYS.completedRuns, "{broken-json");

    await expect(adapter.listCompletedRuns()).resolves.toEqual([]);
  });

  it("stores multiple immutable revisions of the same question", async () => {
    const adapter = createLocalStorageAdapter();
    const source = buildBuiltInQuestionLibrary(siliconHorizonScenario)[0];
    const first = publishQuestion(
      cloneQuestion(source, "local-question", activeSession.createdAt),
      activeSession.createdAt,
    );
    const second = publishQuestion(
      createNextQuestionVersion(first, completedRun.createdAt),
      completedRun.createdAt,
    );

    await adapter.saveQuestionRevision(first);
    await adapter.saveQuestionRevision(second);

    await expect(adapter.listQuestionRevisions()).resolves.toEqual([
      second,
      first,
    ]);
  });

  it("deletes one question revision without affecting other revisions", async () => {
    const adapter = createLocalStorageAdapter();
    const source = buildBuiltInQuestionLibrary(siliconHorizonScenario)[0];
    const first = publishQuestion(
      cloneQuestion(source, "local-question", activeSession.createdAt),
      activeSession.createdAt,
    );
    const second = publishQuestion(
      createNextQuestionVersion(first, completedRun.createdAt),
      completedRun.createdAt,
    );

    await adapter.saveQuestionRevision(first);
    await adapter.saveQuestionRevision(second);
    await adapter.deleteQuestionRevision(first.questionId, first.version);

    await expect(adapter.listQuestionRevisions()).resolves.toEqual([second]);
  });

  it("stores reusable scenario designs locally", async () => {
    const adapter = createLocalStorageAdapter();
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "custom-scenario",
      "Custom Scenario",
      activeSession.createdAt,
    );

    await adapter.saveScenarioDesign(design);

    await expect(adapter.listScenarioDesigns()).resolves.toEqual([design]);
  });

  it("migrates legacy scenario designs to published version one", async () => {
    const adapter = createLocalStorageAdapter();
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "legacy-scenario",
      "Legacy Scenario",
      activeSession.createdAt,
    );
    const {
      scenarioId: _scenarioId,
      version: _version,
      status: _status,
      ...legacy
    } = design;
    localStorage.setItem(
      STORAGE_KEYS.scenarioDesigns,
      JSON.stringify({ version: 1, value: [legacy] }),
    );

    await expect(adapter.listScenarioDesigns()).resolves.toEqual([
      expect.objectContaining({
        id: "legacy-scenario",
        scenarioId: "legacy-scenario",
        version: 1,
        status: "published",
      }),
    ]);
  });

  it("deletes a scenario revision without deleting shared questions", async () => {
    const adapter = createLocalStorageAdapter();
    const source = buildBuiltInQuestionLibrary(siliconHorizonScenario)[0];
    const question = publishQuestion(
      cloneQuestion(source, "shared-question", activeSession.createdAt),
      activeSession.createdAt,
    );
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "draft-to-delete",
      "Draft To Delete",
      activeSession.createdAt,
    );

    await adapter.saveQuestionRevision(question);
    await adapter.saveScenarioDesign(design);
    await adapter.deleteScenarioDesign(design.id);

    await expect(adapter.listScenarioDesigns()).resolves.toEqual([]);
    await expect(adapter.listQuestionRevisions()).resolves.toEqual([question]);
  });

  it("deletes a scenario lineage without deleting completed run history", async () => {
    const adapter = createLocalStorageAdapter();
    const versionOne = publishScenarioDesign(
      createScenarioDesign(
        siliconHorizonScenario,
        "lineage-to-delete",
        "Lineage To Delete",
        activeSession.createdAt,
      ),
      activeSession.createdAt,
    );
    const run = {
      ...completedRun,
      scenarioId: versionOne.scenarioId,
      scenarioVersion: String(versionOne.version),
    };

    await adapter.saveScenarioDesign(versionOne);
    await adapter.saveCompletedRun(run);
    await adapter.deleteScenarioLineage(versionOne.scenarioId);

    await expect(adapter.listScenarioDesigns()).resolves.toEqual([]);
    await expect(adapter.listCompletedRuns()).resolves.toEqual([run]);
  });
});

describe("storage writes when the device is full", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function failNextWrite() {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("exceeded the quota", "QuotaExceededError");
    });
  }

  it("reports a full device as a StorageWriteError rather than a raw DOMException", async () => {
    const adapter = createLocalStorageAdapter();
    failNextWrite();

    await expect(
      adapter.saveInProgressSession(activeSession),
    ).rejects.toBeInstanceOf(StorageWriteError);
  });

  it("explains how to recover in the error the player is shown", async () => {
    const adapter = createLocalStorageAdapter();
    failNextWrite();

    await expect(adapter.saveCompletedRun(completedRun)).rejects.toThrow(
      /storage is full/i,
    );
  });
});
