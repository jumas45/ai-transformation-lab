import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import * as engine from "../engine";
import { ReadinessChart, Sparkline } from "../ReportChart";
import { buildTrajectory } from "../run-insights";
import { builtInScenarios } from "../scenario-packs";

const scenario = builtInScenarios.find((s) => s.id === "retail-margin-growth")!;
const config = engine.calibrateConfigForScenario(
  engine.createConfigPreset("balanced", "learning"),
  scenario,
);
let state = engine.beginSimulation(engine.createSimulation(scenario, config, { seed: "chart" }));
while (state.phase !== "complete") {
  const round = engine.resolveScenarioRound(scenario, state, state.currentRoundIndex);
  state = engine.submitDecision(state, scenario, {
    optionId: round.options[0].id,
    rationale: "Chart test rationale.",
  });
  if (state.phase === "consequence") state = engine.continueSimulation(state, scenario);
}
const first = state.decisions[0];
// The cheapest alternative, so the later choices stay affordable in the replay.
const other = engine
  .resolveScenarioRound(scenario, state, 0)
  .options.filter((o) => o.id !== first.optionId)
  .sort((a, b) => a.budgetCost - b.budgetCost)[0];
const replay = engine.buildCounterfactual(scenario, config, state.decisions, 0, other.id);
const trajectory = buildTrajectory(state, scenario);

describe("readiness chart", () => {
  it("shows the run against its goal and reads out any stage", async () => {
    const user = userEvent.setup();
    render(<ReadinessChart goal={config.successThreshold} trajectory={trajectory} />);
    const chart = screen.getByRole("region", { name: /readiness by stage/i });

    expect(within(chart).getByText(`Goal ${config.successThreshold}`)).toBeInTheDocument();
    await user.click(within(chart).getByRole("button", { name: /^stage 1:/i }));
    expect(within(chart).getByRole("status")).toHaveTextContent(first.optionTitle);
    expect(within(chart).queryByText(/^replay$/i)).not.toBeInTheDocument();
  });

  it("explains each marker with the choice behind it", () => {
    render(<ReadinessChart goal={60} trajectory={trajectory} />);
    const list = screen.getByRole("list", { name: /earlier choices that landed later/i });
    expect(within(list).getAllByRole("listitem")).toHaveLength(
      new Set(trajectory.arrivals.map((a) => a.stage)).size,
    );
    expect(list).toHaveTextContent(trajectory.arrivals[0].cause);
  });

  it("draws the replay as a second, named line", () => {
    render(
      <ReadinessChart
        goal={60}
        replay={buildTrajectory(replay.alternateState, scenario)}
        trajectory={trajectory}
      />,
    );
    expect(screen.getAllByText(/^replay/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^your run/i).length).toBeGreaterThan(0);
  });

  it("offers the same numbers as a table", () => {
    render(<ReadinessChart goal={60} trajectory={trajectory} />);
    const table = screen.getByRole("table", { hidden: true });
    expect(within(table).getAllByRole("row", { hidden: true })).toHaveLength(
      scenario.stages.length + 2,
    );
    expect(table).toHaveTextContent("Transformation debt");
  });

  it("draws a single point without breaking", () => {
    const { container } = render(
      <>
        <ReadinessChart goal={60} trajectory={{ points: trajectory.points.slice(0, 1), arrivals: [] }} />
        <Sparkline values={[50]} />
      </>,
    );
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  });
});
