import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { DecisionRecord } from "../engine";
import { ExecutivePanel, ExecutiveVerdicts, MemoryNote } from "../ExecutiveViews";
import { builtInScenarios } from "../scenario-packs";

const start = builtInScenarios[0].startingMetrics;

describe("executive views", () => {
  it("shows five people, where each stands and which way they moved", () => {
    render(
      <ExecutivePanel
        before={start}
        metrics={{ ...start, workforceTrust: start.workforceTrust + 12 }}
        scenarioId="saas-ai-scale"
      />,
    );
    const panel = screen.getByRole("region", { name: /executive team/i });
    expect(within(panel).getAllByRole("listitem")).toHaveLength(5);
    const people = within(panel).getByText("Luis Farrow").closest("li")!;
    expect(people).toHaveTextContent(/up 12/i);
    expect(people).toHaveTextContent(/backs you|undecided|has doubts/i);
  });

  it("lets the person who would remember say so, quoting only their own words", () => {
    const memory = {
      kind: "gap" as const,
      theme: "C" as const,
      lead: "Your earlier choices on controls, including “X”",
      note: "I can see less than I could.",
      cause: "X",
    };
    const { rerender } = render(<MemoryNote memory={memory} scenarioId="saas-ai-scale" />);
    const note = screen.getByRole("region", { name: /what your earlier choices changed/i });
    expect(note).toHaveTextContent("Anika Sorrell");
    expect(note).toHaveTextContent("“I can see less than I could.”");
    expect(note).toHaveTextContent(memory.lead);
    rerender(<MemoryNote memory={{ ...memory, reported: true }} scenarioId="saas-ai-scale" />);
    expect(note).not.toHaveTextContent("“I can see less");
  });

  it("closes with who would back the next request", () => {
    const lastDecision = { optionTitle: "Ask big", beforeMetrics: start, afterMetrics: start, immediateEffects: [], tags: [] } as unknown as DecisionRecord;
    render(
      <ExecutiveVerdicts final={start} lastDecision={lastDecision} scenarioId="saas-ai-scale" start={start} />,
    );
    expect(screen.getByText(/on your last decision, “Ask big”/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /who would back your next request/i })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });
});
