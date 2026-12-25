import type { AiReviewRecord } from "./ai-review";
import type { GameMode } from "./engine";
import { mergeImportedRuns } from "./run-transfer";
import {
  questionRevisionKey,
  type QuestionRevision,
  type ScenarioDesign,
} from "./scenario-designer";

export interface SessionSummary {
  title: string;
  turn: number;
  capital: number;
  outcome: "in-progress" | "win" | "loss";
  score?: number;
  trajectory?: string;
}

export interface StoredSession {
  id: string;
  scenarioId: string;
  scenarioVersion: string;
  mode: GameMode;
  createdAt: string;
  updatedAt: string;
  seed: string;
  summary: SessionSummary;
  snapshot: unknown;
}

export interface CompletedRunRecord extends StoredSession {
  /** Reviews an external assistant produced for this run, newest first. */
  aiReviews?: AiReviewRecord[];
}

const STORAGE_VERSION = 1;

export const STORAGE_KEYS = {
  activeSession: "atl.activeSession.v1",
  savedSessions: "atl.savedSessions.v1",
  completedRuns: "atl.completedRuns.v1",
  appSettings: "atl.appSettings.v1",
  questionLibrary: "atl.questionLibrary.v1",
  scenarioDesigns: "atl.scenarioDesigns.v1",
} as const;

interface StoredEnvelope<T> {
  version: number;
  value: T;
}

function readValue<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(raw) as StoredEnvelope<T>;
    if (parsed.version !== STORAGE_VERSION || !("value" in parsed)) {
      return fallback;
    }
    return parsed.value;
  } catch {
    return fallback;
  }
}

/**
 * A write that could not be persisted. Reads fall back to a default when the
 * device disagrees with us, but a failed write has no safe fallback: the player
 * must know the run did not save, so this surfaces as a message they can act on.
 */
export class StorageWriteError extends Error {
  constructor() {
    super(
      "This device's storage is full, so nothing was saved. Delete an old run or free up space, then try again.",
    );
    this.name = "StorageWriteError";
  }
}

function writeValue<T>(key: string, value: T) {
  const envelope: StoredEnvelope<T> = {
    version: STORAGE_VERSION,
    value,
  };

  try {
    localStorage.setItem(key, JSON.stringify(envelope));
  } catch {
    throw new StorageWriteError();
  }
}

function normalizeScenarioDesign(design: ScenarioDesign): ScenarioDesign {
  return {
    ...design,
    scenarioId: design.scenarioId ?? design.id,
    version: design.version ?? 1,
    status: design.status ?? "published",
  };
}

function newestSessions(sessions: StoredSession[]): StoredSession[] {
  const byId = new Map<string, StoredSession>();
  sessions.forEach((session) => {
    const existing = byId.get(session.id);
    if (!existing || session.updatedAt > existing.updatedAt) {
      byId.set(session.id, session);
    }
  });
  return [...byId.values()]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export function createLocalStorageAdapter() {
  return {
    async loadActiveSession(): Promise<StoredSession | null> {
      return readValue<StoredSession | null>(STORAGE_KEYS.activeSession, null);
    },
    async saveActiveSession(session: StoredSession): Promise<void> {
      writeValue(STORAGE_KEYS.activeSession, session);
    },
    async clearActiveSession(): Promise<void> {
      localStorage.removeItem(STORAGE_KEYS.activeSession);
    },
    async listSavedSessions(): Promise<StoredSession[]> {
      return readValue<StoredSession[]>(STORAGE_KEYS.savedSessions, []);
    },
    async saveSavedSession(session: StoredSession): Promise<void> {
      const current = readValue<StoredSession[]>(STORAGE_KEYS.savedSessions, []);
      const withoutExisting = current.filter(
        (candidate) => candidate.id !== session.id,
      );
      writeValue(STORAGE_KEYS.savedSessions, [session, ...withoutExisting]);
    },
    async listInProgressSessions(): Promise<StoredSession[]> {
      const saved = readValue<StoredSession[]>(
        STORAGE_KEYS.savedSessions,
        [],
      );
      const active = readValue<StoredSession | null>(
        STORAGE_KEYS.activeSession,
        null,
      );
      return newestSessions(active ? [active, ...saved] : saved);
    },
    async saveInProgressSession(session: StoredSession): Promise<void> {
      const current = await this.listInProgressSessions();
      const next = newestSessions([session, ...current]);
      writeValue(STORAGE_KEYS.savedSessions, next);
      writeValue(STORAGE_KEYS.activeSession, next[0]);
    },
    async deleteInProgressSession(sessionId: string): Promise<void> {
      const current = await this.listInProgressSessions();
      const remaining = current.filter((session) => session.id !== sessionId);
      writeValue(STORAGE_KEYS.savedSessions, remaining);
      if (remaining.length > 0) {
        writeValue(STORAGE_KEYS.activeSession, remaining[0]);
      } else {
        localStorage.removeItem(STORAGE_KEYS.activeSession);
      }
    },
    async saveCompletedRun(run: CompletedRunRecord): Promise<void> {
      const current = readValue<CompletedRunRecord[]>(STORAGE_KEYS.completedRuns, []);
      const withoutExisting = current.filter(
        (candidate) => candidate.id !== run.id,
      );
      writeValue(STORAGE_KEYS.completedRuns, [run, ...withoutExisting]);
    },
    async listCompletedRuns(): Promise<CompletedRunRecord[]> {
      return readValue<CompletedRunRecord[]>(STORAGE_KEYS.completedRuns, []);
    },
    async saveCompletedRunAiReviews(
      runId: string,
      reviews: AiReviewRecord[],
    ): Promise<void> {
      const current = await this.listCompletedRuns();
      if (!current.some((run) => run.id === runId)) return;
      writeValue(
        STORAGE_KEYS.completedRuns,
        current.map((run) =>
          run.id === runId ? { ...run, aiReviews: reviews } : run,
        ),
      );
    },
    async importCompletedRuns(
      runs: CompletedRunRecord[],
    ): Promise<{ added: number; replaced: number }> {
      const current = await this.listCompletedRuns();
      const merged = mergeImportedRuns(current, runs);
      writeValue(STORAGE_KEYS.completedRuns, merged.runs);
      return { added: merged.added, replaced: merged.replaced };
    },
    async deleteCompletedRun(runId: string): Promise<void> {
      const current = await this.listCompletedRuns();
      writeValue(
        STORAGE_KEYS.completedRuns,
        current.filter((run) => run.id !== runId),
      );
    },
    async deleteSavedSession(sessionId: string): Promise<void> {
      const current = readValue<StoredSession[]>(STORAGE_KEYS.savedSessions, []);
      writeValue(
        STORAGE_KEYS.savedSessions,
        current.filter((session) => session.id !== sessionId),
      );
    },
    async listQuestionRevisions(): Promise<QuestionRevision[]> {
      return readValue<QuestionRevision[]>(STORAGE_KEYS.questionLibrary, []);
    },
    async saveQuestionRevision(question: QuestionRevision): Promise<void> {
      const current = readValue<QuestionRevision[]>(
        STORAGE_KEYS.questionLibrary,
        [],
      );
      const key = questionRevisionKey(question);
      const withoutExisting = current.filter(
        (candidate) => questionRevisionKey(candidate) !== key,
      );
      writeValue(STORAGE_KEYS.questionLibrary, [
        question,
        ...withoutExisting,
      ]);
    },
    async deleteQuestionRevision(
      questionId: string,
      version: number,
    ): Promise<void> {
      const current = readValue<QuestionRevision[]>(
        STORAGE_KEYS.questionLibrary,
        [],
      );
      const key = questionRevisionKey({ questionId, version });
      writeValue(
        STORAGE_KEYS.questionLibrary,
        current.filter(
          (candidate) => questionRevisionKey(candidate) !== key,
        ),
      );
    },
    async listScenarioDesigns(): Promise<ScenarioDesign[]> {
      return readValue<ScenarioDesign[]>(
        STORAGE_KEYS.scenarioDesigns,
        [],
      ).map(normalizeScenarioDesign);
    },
    async saveScenarioDesign(design: ScenarioDesign): Promise<void> {
      const current = (
        await this.listScenarioDesigns()
      );
      const withoutExisting = current.filter(
        (candidate) => candidate.id !== design.id,
      );
      writeValue(STORAGE_KEYS.scenarioDesigns, [design, ...withoutExisting]);
    },
    async deleteScenarioDesign(designId: string): Promise<void> {
      const current = await this.listScenarioDesigns();
      writeValue(
        STORAGE_KEYS.scenarioDesigns,
        current.filter((design) => design.id !== designId),
      );
    },
    async deleteScenarioLineage(scenarioId: string): Promise<void> {
      const current = await this.listScenarioDesigns();
      writeValue(
        STORAGE_KEYS.scenarioDesigns,
        current.filter((design) => design.scenarioId !== scenarioId),
      );
    },
  };
}
