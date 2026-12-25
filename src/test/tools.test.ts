/// <reference types="vite/client" />
import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The analysis scripts sit outside `src/`, so nothing else would notice when an
 * engine rule breaks them. Lower budgets did exactly that (ADR-0043).
 */
const all = import.meta.glob("../../tools/*.mts");
const DRAFT_REPORT = "../../tools/draft-report.mts";
const scripts = Object.fromEntries(
  Object.entries(all).filter(([path]) => path !== DRAFT_REPORT),
);
const { process } = globalThis as unknown as { process: { argv: string[] } };
const argv = process.argv;

afterEach(() => {
  process.argv = argv;
  vi.restoreAllMocks();
});

describe("analysis scripts", () => {
  it("are both found", () => {
    expect(Object.keys(scripts)).toHaveLength(2);
  });

  it.each(Object.keys(scripts))(
    "%s runs on a scenario where money runs out",
    async (path) => {
      process.argv = ["node", path, "cost-cutting-mandate"];
      const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
      await scripts[path]();
      expect(log.mock.calls.flat().join("\n")).toMatch(/Cost-Cutting Mandate/);
    },
    60_000,
  );

  it("measures a scenario an AI wrote", async () => {
    process.argv = ["node", DRAFT_REPORT, "src/test/fixtures/bramwell-ai-draft.json"];
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    await all[DRAFT_REPORT]();
    const report = log.mock.calls.flat().join("\n");
    expect(report).toMatch(/Bramwell Industrial Parts Modernization/);
    expect(report).toMatch(/warnings: 8/);
    expect(report).toMatch(/Inventory feed for a major buyer \(real\)/);
    // Net worth 3, 26 and -9, so the favored option leads by 23 and 35.
    expect(report).toMatch(/leads "Rebuild the full warehouse data platform first" by 23/);
    expect(report).toMatch(/leads "Hire an outside integrator to bridge the spreadsheets" by 35.*wins nothing/);
    expect(report).toMatch(/leads of 10 to 20: \d+ of 40/);
  }, 60_000);
});
