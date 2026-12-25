import type { AiReviewRecord } from "./ai-review";
import { GAME_MODES, THRESHOLD_PRESETS, type SimulationState } from "./engine";
import type { CompletedRunRecord } from "./local-storage-adapter";

/**
 * Moves completed plays between devices and people as a single JSON file.
 *
 * A run is already self-describing: `SimulationState.scenarioSnapshot` holds a
 * full clone of the scenario it was played against — every round variant,
 * option, effect, delayed effect, and evidence item — and the app renders a
 * finished run from that snapshot rather than from the live scenario registry.
 * So an export needs no companion question library, and a file opened on a
 * machine that never had the scenario still shows the exact questions, options,
 * and consequences the player faced.
 */

export const RUN_EXPORT_KIND = "atl.completed-runs";
export const RUN_EXPORT_FORMAT_VERSION = 1;

/**
 * Imports share one device's storage with every run already saved on it, so a
 * single oversized file must not be able to consume the quota and cost someone
 * a run that was already safe. A play carries its whole scenario snapshot and
 * up to 100k characters per review, and still lands far below this.
 */
export const RUN_IMPORT_MAX_CHARACTERS = 5_000_000;

export interface RunExportFile {
  kind: typeof RUN_EXPORT_KIND;
  formatVersion: number;
  exportedAt: string;
  runs: CompletedRunRecord[];
}

export interface RunExportMeta {
  exportedAt: string;
}

export type RunImportResult =
  | { ok: true; runs: CompletedRunRecord[] }
  | { ok: false; errors: string[] };

export interface RunMergeResult {
  runs: CompletedRunRecord[];
  added: number;
  replaced: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * A snapshot is replayable only if the engine can rebuild the outcome page from
 * it, which needs the decision history, the run config, and the embedded
 * scenario the decisions point at.
 */
export function isReplayableRunSnapshot(
  value: unknown,
): value is SimulationState {
  if (!isRecord(value)) return false;
  return (
    typeof value.sessionId === "string" &&
    typeof value.phase === "string" &&
    Array.isArray(value.decisions) &&
    isRecord(value.configSnapshot)
  );
}

function hasScenarioDetail(snapshot: SimulationState): boolean {
  const scenario = snapshot.scenarioSnapshot as unknown;
  return isRecord(scenario) && Array.isArray(scenario.rounds);
}

const CONFIG_NUMBERS = [
  "successThreshold",
  "riskLimit",
  "workforceFloor",
  "debtLimit",
  "consequenceSeverity",
] as const;

/**
 * Run config is reported outside the untrusted fence in the generated review
 * brief, because for a run played on this device it is engine-computed. That is
 * only true if the file cannot put arbitrary text there, so config is the one
 * part of an imported snapshot checked field by field rather than by shape.
 */
function hasEngineWrittenConfig(snapshot: SimulationState): boolean {
  const config = snapshot.configSnapshot as unknown;
  if (!isRecord(config)) return false;
  if (!GAME_MODES.includes(config.mode as (typeof GAME_MODES)[number])) {
    return false;
  }
  if (
    !THRESHOLD_PRESETS.includes(
      config.preset as (typeof THRESHOLD_PRESETS)[number],
    )
  ) {
    return false;
  }
  return CONFIG_NUMBERS.every(
    (key) => typeof config[key] === "number" && Number.isFinite(config[key]),
  );
}

function isAiReviewRecord(value: unknown): value is AiReviewRecord {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.source === "string" &&
    typeof value.response === "string" &&
    typeof value.savedAt === "string"
  );
}

export function buildRunExport(
  runs: CompletedRunRecord[],
  meta: RunExportMeta,
): RunExportFile {
  return {
    kind: RUN_EXPORT_KIND,
    formatVersion: RUN_EXPORT_FORMAT_VERSION,
    exportedAt: meta.exportedAt,
    runs: structuredClone(runs),
  };
}

export function serializeRunExport(
  runs: CompletedRunRecord[],
  meta: RunExportMeta,
): string {
  return JSON.stringify(buildRunExport(runs, meta), null, 2);
}

export function runExportFilename(
  runs: CompletedRunRecord[],
  meta: RunExportMeta,
): string {
  const date = meta.exportedAt.slice(0, 10);
  if (runs.length === 1) {
    const title = slug(runs[0].summary?.title ?? "") || "play";
    return `atl-run-${title}-${date}.json`;
  }
  return `atl-runs-${runs.length}-${date}.json`;
}

function runLabel(run: Record<string, unknown>, index: number): string {
  const summary = run.summary;
  if (isRecord(summary) && typeof summary.title === "string" && summary.title) {
    return summary.title;
  }
  if (typeof run.id === "string" && run.id) return run.id;
  return `Play ${index + 1}`;
}

function validateRun(value: unknown, index: number): string[] {
  const label = isRecord(value) ? runLabel(value, index) : `Play ${index + 1}`;
  if (!isRecord(value)) {
    return [`${label}: this entry is not a completed play.`];
  }
  if (typeof value.id !== "string" || value.id.length === 0) {
    return [`${label}: this play has no id, so it cannot be stored.`];
  }
  if (!isReplayableRunSnapshot(value.snapshot)) {
    return [`${label}: this play has no replayable decision history.`];
  }
  if (!hasScenarioDetail(value.snapshot)) {
    return [
      `${label}: this play is missing the question detail it was played against.`,
    ];
  }
  if (!hasEngineWrittenConfig(value.snapshot)) {
    return [`${label}: the run settings on this play are not valid.`];
  }
  if (value.aiReviews !== undefined) {
    if (!Array.isArray(value.aiReviews)) {
      return [`${label}: the AI reviews on this play are not a list.`];
    }
    if (!value.aiReviews.every(isAiReviewRecord)) {
      return [`${label}: an AI review on this play is not a saved review.`];
    }
  }
  return [];
}

export function parseRunExport(raw: string): RunImportResult {
  if (raw.length > RUN_IMPORT_MAX_CHARACTERS) {
    return {
      ok: false,
      errors: [
        "That file is too large to import. It would fill this device's storage and cost you runs already saved here.",
      ],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, errors: ["That file is not valid JSON."] };
  }

  if (!isRecord(parsed) || parsed.kind !== RUN_EXPORT_KIND) {
    return {
      ok: false,
      errors: ["That file is not an exported play from this simulator."],
    };
  }

  if (typeof parsed.formatVersion !== "number") {
    return {
      ok: false,
      errors: ["That export does not say which format version it uses."],
    };
  }

  if (parsed.formatVersion > RUN_EXPORT_FORMAT_VERSION) {
    return {
      ok: false,
      errors: [
        "That export was written by a newer version of this simulator. Update before importing it.",
      ],
    };
  }

  if (!Array.isArray(parsed.runs) || parsed.runs.length === 0) {
    return { ok: false, errors: ["That export contains no completed plays."] };
  }

  const errors = parsed.runs.flatMap((run, index) => validateRun(run, index));
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, runs: structuredClone(parsed.runs) as CompletedRunRecord[] };
}

/**
 * Reviews are keyed by id, so re-importing a file never duplicates a review and
 * never drops one the local copy has but the file does not. When both sides
 * carry the same id the imported text wins, since the person importing is
 * choosing to take that file's version of the run.
 *
 * A review the device did not already have is marked `imported`, so the reader
 * can tell advice they watched an assistant produce from advice that arrived in
 * someone else's file. The flag is decided here rather than trusted from the
 * file, which could otherwise present its own reviews as locally obtained.
 */
function mergeAiReviews(
  local: AiReviewRecord[] | undefined,
  incoming: AiReviewRecord[] | undefined,
): AiReviewRecord[] | undefined {
  const byId = new Map<string, AiReviewRecord>();
  (local ?? []).forEach((entry) => byId.set(entry.id, entry));
  (incoming ?? []).forEach((entry) => {
    const held = byId.get(entry.id);
    const next: AiReviewRecord = { ...entry };
    if (held) {
      // Already on this device: keep whatever provenance it already carried.
      if (held.imported) next.imported = true;
      else delete next.imported;
    } else {
      next.imported = true;
    }
    byId.set(entry.id, next);
  });
  if (byId.size === 0) return undefined;
  return [...byId.values()].sort((left, right) =>
    right.savedAt.localeCompare(left.savedAt),
  );
}

export interface RunImportPlan {
  added: number;
  replaced: number;
  /** Titles of the plays already on this device that the file would rewrite. */
  replacedTitles: string[];
}

/**
 * What an import would do, computed before anything is written, so the person
 * importing can be asked about overwrites while they are still avoidable.
 */
export function planRunImport(
  existing: CompletedRunRecord[],
  incoming: CompletedRunRecord[],
): RunImportPlan {
  const existingById = new Map(existing.map((run) => [run.id, run]));
  const replaced = incoming.filter((run) => existingById.has(run.id));
  return {
    added: incoming.length - replaced.length,
    replaced: replaced.length,
    replacedTitles: replaced.map(
      (run) => existingById.get(run.id)?.summary?.title ?? run.id,
    ),
  };
}

export function mergeImportedRuns(
  existing: CompletedRunRecord[],
  incoming: CompletedRunRecord[],
): RunMergeResult {
  const existingById = new Map(existing.map((run) => [run.id, run]));
  let added = 0;
  let replaced = 0;

  const merged = incoming.map((run) => {
    const local = existingById.get(run.id);
    if (local) {
      replaced += 1;
    } else {
      added += 1;
    }
    const aiReviews = mergeAiReviews(local?.aiReviews, run.aiReviews);
    const next: CompletedRunRecord = structuredClone(run);
    if (aiReviews) {
      next.aiReviews = aiReviews;
    } else {
      delete next.aiReviews;
    }
    return next;
  });

  const incomingIds = new Set(incoming.map((run) => run.id));
  return {
    runs: [...merged, ...existing.filter((run) => !incomingIds.has(run.id))],
    added,
    replaced,
  };
}
