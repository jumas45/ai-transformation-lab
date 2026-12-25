import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CASES, caseFor, casesIn } from "../real-cases";
import { RealCaseNote } from "../RealCaseViews";
import { builtInScenarios } from "../scenario-packs";

const everyRound = builtInScenarios.flatMap((scenario) =>
  scenario.stages.flatMap((stage, index) =>
    [scenario.rounds[index], ...(scenario.roundVariants[stage.id] ?? [])].map(
      (round) => ({ scenario, index, round }),
    ),
  ),
);

describe("real cases", () => {
  it("carry a checked source, a date and a takeaway", () => {
    expect(CASES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(CASES.map((item) => item.id)).size).toBe(CASES.length);
    for (const item of CASES) {
      expect(item.sources.length).toBeGreaterThan(0);
      for (const source of item.sources) expect(source.url).toMatch(/^https:\/\//);
      expect(item.year).toMatch(/^20\d\d/);
      expect(item.lesson.length).toBeGreaterThan(20);
    }
  });

  it("are each used somewhere, and never on every question", () => {
    const matched = everyRound.map(({ scenario, index, round }) => caseFor(scenario.id, index, round.id));
    expect(new Set(matched.filter(Boolean).map((item) => item!.id)).size).toBe(CASES.length);
    const share = matched.filter(Boolean).length / matched.length;
    expect(share).toBeGreaterThan(0.1);
    expect(share).toBeLessThan(0.5);
  });

  it("appear once each in a finished run", () => {
    const scenario = builtInScenarios.find((s) => s.id === "healthcare-clinical-adoption")!;
    const ids = scenario.rounds.map((round) => round.id);
    const found = casesIn(scenario.id, ids);
    expect(found.length).toBeGreaterThan(0);
    expect(new Set(found.map((item) => item.id)).size).toBe(found.length);
  });

  it("never show the same case at two stages of a scenario", () => {
    for (const scenario of builtInScenarios) {
      const stagesByCase = new Map<string, Set<number>>();
      for (const { index, round } of everyRound.filter((entry) => entry.scenario === scenario)) {
        const item = caseFor(scenario.id, index, round.id);
        if (item) stagesByCase.set(item.id, (stagesByCase.get(item.id) ?? new Set()).add(index));
      }
      for (const [id, stages] of stagesByCase) expect(stages.size, `${scenario.id} ${id}`).toBe(1);
    }
  });

  it("reach every built-in scenario", () => {
    const covered = new Set(
      everyRound.filter(({ scenario, index, round }) => caseFor(scenario.id, index, round.id)).map(({ scenario }) => scenario.id),
    );
    expect(builtInScenarios.map((s) => s.id).filter((id) => !covered.has(id))).toEqual([]);
  });

  it("link out safely and say they are real", () => {
    render(<RealCaseNote item={CASES[0]} />);
    expect(screen.getByRole("region", { name: /from the real world/i })).toBeInTheDocument();
    const link = screen.getAllByRole("link")[0];
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveAttribute("target", "_blank");
  });
});
