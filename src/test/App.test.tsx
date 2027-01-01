import { render, screen, within, waitFor } from "@testing-library/react";
import { SCENARIO_BLUEPRINT_EXAMPLE } from "../scenario-blueprint";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import {
  beginSimulation,
  calibrateConfigForScenario,
  continueSimulation,
  createConfigPreset,
  createSimulation,
  DEFAULT_SCORING_WEIGHTS,
  generateExecutiveReport,
  resolveScenarioRound,
  submitDecision,
  type SimulationState,
} from "../engine";
import { siliconHorizonScenario } from "../scenario";
import { builtInScenarios } from "../scenario-packs";

// Ids seed the question draw, so left alone each run of this file would meet
// different questions and prices.
function pinDraws() {
  let next = 0;
  vi.spyOn(globalThis.crypto, "randomUUID").mockImplementation(
    () => `00000000-0000-4000-8000-${String((next += 1)).padStart(12, "0")}`,
  );
}

// Plays a run with the engine and archives it the way App does, so tests about
// the completed-run page do not have to click through every stage. Always takes
// the cheapest option so the budget never blocks a round.
function seedCompletedRun(): SimulationState {
  let state = beginSimulation(
    createSimulation(
      siliconHorizonScenario,
      createConfigPreset("balanced", "learning"),
      { seed: "ai-review-app-tests" },
    ),
  );

  while (state.phase !== "complete") {
    if (state.phase === "consequence") {
      state = continueSimulation(state, siliconHorizonScenario);
      continue;
    }
    const round = resolveScenarioRound(
      siliconHorizonScenario,
      state,
      state.currentRoundIndex,
    );
    const cheapest = [...round.options].sort(
      (left, right) => left.budgetCost - right.budgetCost,
    )[0];
    state = submitDecision(state, siliconHorizonScenario, {
      optionId: cheapest.id,
      rationale: "We protected trust while the value case compounded.",
    });
  }

  const report = generateExecutiveReport(state, siliconHorizonScenario);
  localStorage.setItem(
    "atl.completedRuns.v1",
    JSON.stringify({
      version: 1,
      value: [
        {
          id: state.sessionId,
          scenarioId: state.scenarioId,
          scenarioVersion: state.scenarioVersion,
          mode: state.configSnapshot.mode,
          createdAt: state.startedAt,
          updatedAt: state.completedAt,
          seed: state.seed,
          summary: {
            title: state.scenarioTitle,
            turn: state.maxRounds,
            capital: state.resources.budgetRemaining,
            outcome: report.goalAttainment.allMet ? "win" : "loss",
            score: report.overallScore,
            trajectory: report.trajectory,
          },
          snapshot: state,
        },
      ],
    }),
  );
  window.history.replaceState({}, "", `/history/${state.sessionId}`);
  return state;
}

async function openAiReviewTab(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("tab", { name: /ai review/i }));
}

async function chooseSiliconHorizon(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(
    screen.getByRole("combobox", { name: /scenario/i }),
    "silicon-horizon",
  );
}

async function completeSetup(
  user: ReturnType<typeof userEvent.setup>,
  mode: "learning" | "assessment" = "learning",
) {
  await user.click(screen.getByRole("button", { name: /continue to setup/i }));
  if (mode === "assessment") {
    await user.click(screen.getByRole("radio", { name: /assessment mode/i }));
  }
  await user.click(screen.getByRole("button", { name: /confirm setup/i }));
}

async function startSession(
  user: ReturnType<typeof userEvent.setup>,
  mode: "learning" | "assessment" = "learning",
) {
  await completeSetup(user, mode);
  await user.click(screen.getByRole("button", { name: /launch simulation/i }));
  await user.click(screen.getByRole("button", { name: /enter command center/i }));
}

async function openDesigner(
  user: ReturnType<typeof userEvent.setup>,
  scenarioName: RegExp = /silicon horizon/i,
) {
  await user.click(
    screen.getByRole("button", { name: /open scenario designer/i }),
  );
  const picker = screen.getByRole("dialog", { name: /choose a scenario/i });
  await user.click(
    within(scenarioList(picker)).getByRole("option", { name: scenarioName }),
  );
}

// The picker also holds a search combobox, so scenario results are scoped to
// the search listbox.
function scenarioList(picker: HTMLElement) {
  return within(picker).getByRole("listbox", { name: /scenarios/i });
}

async function openBlankScenarioChoice(
  user: ReturnType<typeof userEvent.setup>,
) {
  await user.click(screen.getByRole("button", { name: /new scenario/i }));
}

async function startFromScratch(user: ReturnType<typeof userEvent.setup>) {
  await openBlankScenarioChoice(user);
  await user.click(
    screen.getByRole("button", { name: /start from scratch/i }),
  );
}

// Puts a published custom question in the shared library as though it had been
// authored in an earlier scenario that used this stage id.
function seedLibraryQuestion(
  stageId: string,
  title: string,
  overrides: { questionId?: string; createdAt?: string } = {},
) {
  const questionId =
    overrides.questionId ?? `seeded-${stageId}-${slugForTest(title)}`;
  const createdAt = overrides.createdAt ?? "2026-07-01T00:00:00.000Z";
  const roundId = `${questionId}-v1`;
  const option = (index: number) => ({
    id: `${roundId}-choice-${index}`,
    title: `Choice ${index}`,
    summary: "A summary long enough to be meaningful.",
    tradeoff: "The tradeoff this choice accepts.",
    budgetCost: 1_000_000,
    effects: [{ metric: "valueOutlook", delta: 5 }],
    delayedEffects: [],
    tags: [],
    framework: "Value realization",
    coaching: "Why this choice matters.",
    action: "The next step to take.",
  });

  saveLibrary([
    {
      questionId,
      version: 1,
      stageId,
      status: "published",
      origin: "custom",
      createdAt,
      updatedAt: createdAt,
      round: {
        id: roundId,
        sequence: 1,
        title,
        decision: `Decide how to handle ${title}.`,
        tension: "Speed versus control",
        stakeholder: "CTO",
        briefing: `A detailed briefing for ${title}.`,
        evidence: [
          {
            id: `${roundId}-evidence-1`,
            type: "brief",
            title: "Board mandate",
            summary: "Show measurable value inside 12 months.",
            detail: "The board expects quarterly evidence of progress.",
          },
        ],
        options: [option(1), option(2)],
      },
    },
  ]);
}

// Recreates what an AI import followed by a publish leaves behind: a published
// scenario parented to the blank canvas, carrying its own stages, whose pinned
// questions live in the shared library.
function seedBlankDesign(title: string, questionTitles: string[]) {
  const designId = slugForTest(title);
  const stageId = `${designId}-stage-1`;
  questionTitles.forEach((questionTitle) =>
    seedLibraryQuestion(stageId, questionTitle),
  );

  localStorage.setItem(
    "atl.scenarioDesigns.v1",
    JSON.stringify({
      version: 1,
      value: [
        {
          id: designId,
          scenarioId: designId,
          version: 1,
          status: "published",
          baseScenarioId: "blank-canvas",
          title,
          summary: "An imported scenario.",
          industry: "Semiconductors",
          mandate: "Prove the value case.",
          constraints: [],
          startingCapital: 20_000_000,
          stages: [{ id: stageId, title: "Opening move" }],
          questionRefs: questionTitles.map((questionTitle) => ({
            questionId: `seeded-${stageId}-${slugForTest(questionTitle)}`,
            version: 1,
            stageId,
          })),
          scoringWeights: DEFAULT_SCORING_WEIGHTS,
          createdAt: "2026-07-01T00:00:00.000Z",
          updatedAt: "2026-07-01T00:00:00.000Z",
        },
      ],
    }),
  );
}

// A second published scenario on the Silicon Horizon base that pins one of its
// built-in questions, so that question is shared rather than used alone.
function seedDesignPinning(questionId: string) {
  const stageId = siliconHorizonScenario.stages?.[0]?.id ?? questionId;

  localStorage.setItem(
    "atl.scenarioDesigns.v1",
    JSON.stringify({
      version: 1,
      value: [
        {
          id: "borrowing-design",
          scenarioId: "borrowing-design",
          version: 1,
          status: "published",
          baseScenarioId: siliconHorizonScenario.id,
          title: "Borrowing Design",
          summary: "A scenario that reuses a built-in question.",
          industry: "Semiconductors",
          mandate: "Prove the value case.",
          constraints: [],
          startingCapital: 20_000_000,
          stages: [{ id: stageId, title: "Opening move" }],
          questionRefs: [{ questionId, version: 1, stageId }],
          scoringWeights: DEFAULT_SCORING_WEIGHTS,
          createdAt: "2026-07-01T00:00:00.000Z",
          updatedAt: "2026-07-01T00:00:00.000Z",
        },
      ],
    }),
  );
}

function slugForTest(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

function saveLibrary(additions: unknown[]) {
  const key = "atl.questionLibrary.v1";
  const existing = localStorage.getItem(key);
  const current = existing
    ? (JSON.parse(existing) as { value: unknown[] }).value
    : [];
  localStorage.setItem(
    key,
    JSON.stringify({ version: 1, value: [...current, ...additions] }),
  );
}

async function submitRound(
  user: ReturnType<typeof userEvent.setup>,
  optionName?: RegExp,
) {
  const option = optionName
    ? screen.getByRole("radio", { name: optionName })
    : screen.getAllByRole<HTMLInputElement>("radio").find((radio) => !radio.disabled)!;
  await user.click(option);
  await user.type(
    screen.getByLabelText(/decision rationale/i),
    "This choice connects measurable value to durable enterprise capability.",
  );
  await user.click(screen.getByRole("button", { name: /submit decision/i }));
}

describe("AI Transformation Lab MVP", () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, "", "/");
    // Layout-dependent behavior reads window.innerWidth, so reset jsdom's default.
    window.innerWidth = 1024;
    vi.restoreAllMocks();
    pinDraws();
  });

  it("launches the selected mode with an immutable threshold configuration", async () => {
    const user = userEvent.setup();
    render(<App />);
    await chooseSiliconHorizon(user);

    await completeSetup(user, "assessment");
    await user.click(screen.getByRole("button", { name: /launch simulation/i }));

    expect(
      screen.getByRole("heading", { name: /your mandate/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/assessment mode/i)).toBeInTheDocument();
    expect(screen.getByText(/you have \$18m to spend/i)).toBeInTheDocument();
    expect(screen.getByText(/randomized question mix/i)).toBeInTheDocument();
  });

  it("re-derives the success threshold when the scenario changes", async () => {
    const user = userEvent.setup();
    render(<App />);
    await chooseSiliconHorizon(user);

    const calibratedFor = (scenarioId: string) =>
      calibrateConfigForScenario(
        createConfigPreset("balanced", "learning"),
        builtInScenarios.find((scenario) => scenario.id === scenarioId)!,
      ).successThreshold;

    const successThreshold = () =>
      Number(
        (screen.getByLabelText(/success threshold/i) as HTMLInputElement).value,
      );

    await user.click(screen.getByRole("button", { name: /continue to setup/i }));

    expect(successThreshold()).toBe(calibratedFor(siliconHorizonScenario.id));
    expect(successThreshold()).toBeLessThan(70);

    await user.selectOptions(
      screen.getByRole("combobox", { name: /scenario/i }),
      "healthcare-clinical-adoption",
    );
    await user.click(screen.getByRole("button", { name: /continue to setup/i }));

    expect(successThreshold()).toBe(calibratedFor("healthcare-clinical-adoption"));
    expect(successThreshold()).not.toBe(
      calibratedFor(siliconHorizonScenario.id),
    );
    expect(
      screen.queryByText(/success threshold is above the recommended/i),
    ).not.toBeInTheDocument();
  });

  it("offers every built-in scenario and launches a variable-stage industry pack", async () => {
    const user = userEvent.setup();
    render(<App />);

    const scenarioSelect = screen.getByRole("combobox", {
      name: /scenario/i,
    });
    expect(within(scenarioSelect).getAllByRole("option")).toHaveLength(15);

    await user.selectOptions(scenarioSelect, "saas-ai-scale");

    expect(
      screen.getByRole("heading", { name: /cloud velocity/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("SaaS")).toBeInTheDocument();
    expect(screen.getByText("6 stages")).toBeInTheDocument();

    await completeSetup(user);
    await user.click(screen.getByRole("button", { name: /launch simulation/i }));

    expect(screen.getAllByText("$4.9M").length).toBeGreaterThan(0);
    expect(screen.getByText(/six questions/i)).toBeInTheDocument();
  });

  it("groups scenarios by category in a left-side scenario picker", async () => {
    render(<App />);

    const picker = await screen.findByRole("region", {
      name: /choose your scenario/i,
    });
    const setup = screen.getByRole("region", {
      name: /configure your run/i,
    });
    const scenarioSelect = within(picker).getByRole("combobox", {
      name: /scenario/i,
    });

    expect(picker.closest(".hero-panel")).not.toBeNull();
    expect(
      within(setup).queryByRole("combobox", { name: /scenario/i }),
    ).not.toBeInTheDocument();
    expect(
      within(scenarioSelect).getByRole("group", {
        name: /industry scenarios/i,
      }),
    ).toBeInTheDocument();
    expect(
      within(scenarioSelect).getByRole("group", {
        name: /core challenges/i,
      }),
    ).toBeInTheDocument();
    expect(
      within(
        within(scenarioSelect).getByRole("group", {
          name: /industry scenarios/i,
        }),
      ).getAllByRole("option"),
    ).toHaveLength(10);
      expect(
        within(
          within(scenarioSelect).getByRole("group", {
            name: /core challenges/i,
          }),
        ).getAllByRole("option"),
      ).toHaveLength(5);
      expect(
        within(scenarioSelect).getByRole("option", {
          name: "Silicon Horizon (Semiconductor Manufacturing)",
        }),
      ).toBeInTheDocument();
    });

  it("uses explicit Start New, Continue, and Previous Plays home views", async () => {
    render(<App />);

    const navigation = await screen.findByRole("navigation", {
      name: /home sections/i,
    });
    const startNew = within(navigation).getByRole("button", {
      name: /start new/i,
    });
    const continueRun = within(navigation).getByRole("button", {
      name: /continue/i,
    });
    const previousPlays = within(navigation).getByRole("button", {
      name: /previous plays/i,
    });
    expect(startNew).toHaveAttribute("aria-pressed", "true");
    expect(startNew.querySelector('[data-icon="forward"]')).not.toBeNull();
    expect(continueRun.querySelector('[data-icon="resume"]')).not.toBeNull();
    expect(previousPlays.querySelector('[data-icon="history"]')).not.toBeNull();
    expect(screen.queryByLabelText(/previous plays/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /practice the decisions before the stakes are real/i,
      }),
    ).toHaveClass("compact-home-title");
  });

  it("presents the product with an accessible decision-path logo", async () => {
    render(<App />);

    expect(
      await screen.findByRole("img", { name: /ai transformation lab logo/i }),
    ).toHaveClass("brand-symbol");
  });

  it("omits the redundant local scenario-library header label", async () => {
    render(<App />);

    await screen.findByRole("navigation", { name: /home sections/i });
    expect(
      screen.queryByText(/scenario library.*local mvp/i),
    ).not.toBeInTheDocument();
  });

  it("uses a compact, content-sized start-new layout", async () => {
    render(<App />);

    expect(await screen.findByTestId("start-new-layout")).toHaveClass(
      "compact-landing-grid",
    );
    expect(
      screen.getByRole("region", { name: /configure your run/i }),
    ).toHaveClass("content-sized-setup");
  });

  it("keeps only the scenario-specific facts in the step 1 pill row", async () => {
    render(<App />);

    const picker = await screen.findByRole("region", {
      name: /choose your scenario/i,
    });

    expect(within(picker).getByText(/\d+ stages/)).toBeInTheDocument();
    expect(within(picker).getByText(/\d+-question pool/)).toBeInTheDocument();
    expect(within(picker).queryByText(/minutes/i)).not.toBeInTheDocument();
    expect(
      within(picker).queryByText(/local & private/i),
    ).not.toBeInTheDocument();
  });

  it("focuses step 1 and locks step 2 until the scenario is confirmed", async () => {
    render(<App />);

    const picker = await screen.findByRole("region", {
      name: /choose your scenario/i,
    });
    const setup = screen.getByRole("region", { name: /configure your run/i });

    expect(
      within(picker).getByRole("combobox", { name: /scenario/i }),
    ).toHaveFocus();
    expect(setup).toHaveClass("is-locked");
    expect(setup).toHaveAttribute("aria-disabled", "true");
  });

  it("unlocks step 2 and moves focus to it after continuing from step 1", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      await screen.findByRole("button", { name: /continue to setup/i }),
    );

    const setup = screen.getByRole("region", { name: /configure your run/i });
    expect(setup).not.toHaveClass("is-locked");
    expect(setup).toHaveAttribute("aria-disabled", "false");
    expect(setup).toHaveFocus();
  });

  it("keeps launch disabled until both steps are confirmed", async () => {
    const user = userEvent.setup();
    render(<App />);
    await chooseSiliconHorizon(user);

    const launch = await screen.findByRole("button", {
      name: /launch simulation/i,
    });
    expect(launch).toBeDisabled();
    expect(screen.getByTestId("launch-hint")).toHaveTextContent(
      /step 1 to continue/i,
    );

    await user.click(
      screen.getByRole("button", { name: /continue to setup/i }),
    );
    expect(launch).toBeDisabled();
    expect(screen.getByTestId("launch-hint")).toHaveTextContent(
      /complete step 2 to launch/i,
    );

    await user.click(screen.getByRole("button", { name: /confirm setup/i }));
    expect(launch).toBeEnabled();
    expect(screen.getByTestId("launch-hint")).toHaveTextContent(
      /ready.*silicon horizon.*learning mode/i,
    );
  });

  it("confirms step 2 with a prominent button rather than a small checkbox", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      await screen.findByRole("button", { name: /continue to setup/i }),
    );

    expect(
      screen.queryByRole("checkbox", { name: /reviewed this setup/i }),
    ).toBeNull();

    const confirm = screen.getByRole("button", { name: /confirm setup/i });
    expect(confirm).toHaveAttribute("aria-pressed", "false");

    await user.click(confirm);

    expect(confirm).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: /launch simulation/i }),
    ).toBeEnabled();
  });

  it("scrolls the launch action into view and marks it ready once both steps are confirmed", async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView");
    render(<App />);

    const launch = await screen.findByRole("button", {
      name: /launch simulation/i,
    });
    expect(launch).not.toHaveClass("is-ready");

    await completeSetup(user);

    expect(launch).toHaveClass("is-ready");
    expect(scrollIntoView).toHaveBeenCalled();
    expect(scrollIntoView.mock.instances.at(-1)).toBe(launch);
  });

  it("marks Continue to setup as the pending action until step 1 is confirmed", async () => {
    const user = userEvent.setup();
    render(<App />);

    const advance = await screen.findByRole("button", {
      name: /continue to setup/i,
    });
    expect(advance).toHaveClass("is-ready");

    await user.click(advance);

    expect(advance).not.toHaveClass("is-ready");
  });

  it("scrolls Continue to setup into view on a stacked layout when the scenario changes", async () => {
    const user = userEvent.setup();
    window.innerWidth = 800;
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView");
    render(<App />);

    const advance = await screen.findByRole("button", {
      name: /continue to setup/i,
    });
    await user.selectOptions(
      screen.getByRole("combobox", { name: /scenario/i }),
      "retail-margin-growth",
    );

    expect(scrollIntoView.mock.instances.at(-1)).toBe(advance);
  });

  it("leaves the scroll position alone when both steps are already side by side", async () => {
    const user = userEvent.setup();
    window.innerWidth = 1400;
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView");
    render(<App />);

    await screen.findByRole("button", { name: /continue to setup/i });
    await user.selectOptions(
      screen.getByRole("combobox", { name: /scenario/i }),
      "retail-margin-growth",
    );

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("re-locks step 2 and clears the review when the scenario changes", async () => {
    const user = userEvent.setup();
    render(<App />);

    await completeSetup(user);
    const launch = screen.getByRole("button", { name: /launch simulation/i });
    expect(launch).toBeEnabled();

    await user.selectOptions(
      screen.getByRole("combobox", { name: /scenario/i }),
      "saas-ai-scale",
    );

    const setup = screen.getByRole("region", { name: /configure your run/i });
    expect(setup).toHaveClass("is-locked");
    expect(launch).toBeDisabled();
    expect(screen.getByTestId("launch-hint")).toHaveTextContent(
      /step 1 to continue/i,
    );

    // The earlier confirmation is stale, so step 2 must be reviewed again.
    await user.click(
      screen.getByRole("button", { name: /continue to setup/i }),
    );
    expect(
      screen.getByRole("button", { name: /confirm setup/i }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(launch).toBeDisabled();
  });

  it("centers the launch action below both steps instead of inside step 2", async () => {
    render(<App />);

    const launch = await screen.findByRole("button", {
      name: /launch simulation/i,
    });
    const setup = screen.getByRole("region", { name: /configure your run/i });

    expect(setup).not.toContainElement(launch);
    expect(launch.closest(".launch-footer")).not.toBeNull();
  });

  it("offers the scenario designer from the header, independent of setup", async () => {
    render(<App />);

    const banner = await screen.findByRole("banner");
    expect(
      within(banner).getByRole("button", { name: /open scenario designer/i }),
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("region", { name: /configure your run/i }),
      ).queryByRole("button", { name: /open scenario designer/i }),
    ).not.toBeInTheDocument();
  });

  it("keeps threshold customization collapsed until requested", async () => {
    render(<App />);

    const summary = await screen.findByText(/customize success thresholds/i);
    expect(summary.closest("details")).not.toHaveAttribute("open");
  });

  it("updates the URL when switching home sections", async () => {
    const user = userEvent.setup();
    render(<App />);

    const navigation = await screen.findByRole("navigation", {
      name: /home sections/i,
    });
    await user.click(
      within(navigation).getByRole("button", { name: /continue/i }),
    );
    expect(window.location.pathname).toBe("/continue");

    await user.click(
      screen.getByRole("button", { name: /previous plays/i }),
    );
    expect(window.location.pathname).toBe("/history");
  });

  it("uses the landing header space for the product promise", async () => {
    render(<App />);

    const banner = await screen.findByRole("banner");
    expect(
      within(banner).getByRole("heading", {
        name: /practice the decisions before the stakes are real/i,
      }),
    ).toHaveClass("header-home-title");
    expect(
      within(banner).getByText(
        /rehearse consequential ai transformation decisions/i,
      ),
    ).toHaveClass("header-home-copy");
  });

  it("lets an author manage ordered stages without exposing branching rules", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));

    expect(screen.getAllByLabelText(/stage \d+ title/i)).toHaveLength(5);
    await user.click(screen.getByRole("button", { name: /add stage/i }));

    const titles = screen.getAllByLabelText(/stage \d+ title/i);
    expect(titles).toHaveLength(6);
    await user.clear(titles[5]);
    await user.type(titles[5], "Sustain the operating model");
    expect(titles[5]).toHaveValue("Sustain the operating model");

    await user.click(
      screen.getByRole("button", { name: /move stage 6 up/i }),
    );
    expect(screen.getAllByLabelText(/stage \d+ title/i)[4]).toHaveValue(
      "Sustain the operating model",
    );

    expect(screen.queryByText(/branch condition/i)).not.toBeInTheDocument();
  });

  it("uses the chosen built-in scenario as the authoring template", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user, /cloud velocity/i);

    expect(
      screen.getByRole("heading", { name: /cloud velocity/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /clone scenario cloud velocity/i }),
    );
    expect(screen.getAllByLabelText(/stage \d+ title/i)).toHaveLength(6);
  });

  it("offers every built-in scenario in the designer picker", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );
    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });

    expect(within(picker).getAllByText(/^built-in$/i)).toHaveLength(15);
  });

  it("edits inherited threshold recommendations in a scenario draft", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));

    const recommendedMinimum = screen.getByLabelText(
      /recommended success minimum/i,
    );
    await user.clear(recommendedMinimum);
    await user.type(recommendedMinimum, "74");
    expect(recommendedMinimum).toHaveValue(74);
    expect(
      screen.getByText(/recommendations guide run setup without blocking/i),
    ).toBeInTheDocument();
  });

  it("edits the mandate, constraints, and investment envelope in a scenario draft", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));

    const mandate = screen.getByLabelText(/executive mandate/i);
    const constraints = screen.getByLabelText(/known constraints/i);
    const envelope = screen.getByLabelText(/investment envelope/i);

    // seeded from the base scenario, not blank
    expect((mandate as HTMLTextAreaElement).value.length).toBeGreaterThan(0);
    expect((constraints as HTMLTextAreaElement).value.length).toBeGreaterThan(0);
    expect(Number((envelope as HTMLInputElement).value)).toBeGreaterThan(0);

    await user.clear(mandate);
    await user.type(mandate, "Deliver secure AI value in 12 months.");
    expect(mandate).toHaveValue("Deliver secure AI value in 12 months.");

    await user.clear(constraints);
    await user.type(constraints, "Legacy core systems{enter}Regulatory scrutiny");
    expect(constraints).toHaveValue("Legacy core systems\nRegulatory scrutiny");

    await user.clear(envelope);
    await user.type(envelope, "25000000");
    expect(envelope).toHaveValue(25000000);
  });

  it("edits inherited per-metric scoring weights in advanced scenario settings", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));
    await user.click(
      screen.getByText(/advanced scoring settings/i),
    );

    const valueWeight = screen.getByLabelText(/value outlook weight/i);
    const riskWeight = screen.getByLabelText(/risk exposure weight/i);
    // Silicon Horizon's own scorecard: a fab counts continuity and exposure
    // above the flat 12.5, and discounts delivery speed to pay for it.
    expect(valueWeight).toHaveValue(12.5);
    expect(riskWeight).toHaveValue(18.5);
    expect(screen.getByText(/total weight.*100%/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/adjust the weights to total 100/i),
    ).not.toBeInTheDocument();

    await user.clear(valueWeight);
    await user.type(valueWeight, "20");

    expect(screen.getByText(/total weight.*107\.5%/i)).toBeInTheDocument();
    expect(
      screen.getByText(/adjust the weights to total 100/i),
    ).toBeInTheDocument();
  });

  // The posture is a scored lever, not flavour (ADR-0031), and until now the
  // only way to set one was to come in through the AI import path.
  it("edits the organization's starting position in advanced scenario settings", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(
      screen.getByRole("button", { name: /clone scenario silicon horizon/i }),
    );
    await user.click(screen.getByText(/advanced scoring settings/i));

    const governance = screen.getByLabelText(/governance maturity start/i);
    const momentum = screen.getByLabelText(/delivery momentum start/i);

    // seeded from the base scenario rather than blank or flat
    expect(Number((governance as HTMLInputElement).value)).toBeGreaterThan(0);
    expect((momentum as HTMLInputElement).value).not.toBe(
      (governance as HTMLInputElement).value,
    );

    await user.clear(governance);
    await user.type(governance, "58");
    expect(governance).toHaveValue(58);
  });

  it("holds a scenario built in the designer to the same content bar as an import", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);

    expect(
      await screen.findByRole("region", { name: /quality check/i }),
    ).toHaveTextContent(/blank canvas, not an organization/i);
  });

  it("explains the simulation calculations and authoring model on a help page", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /how simulation works/i }),
    );

    expect(window.location.pathname).toBe("/help");
    expect(
      screen.getByRole("heading", { name: /how the simulation works/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /how the overall score is calculated/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /designing stages and questions/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/each metric.*score.*weight/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/must total 100/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /worked scoring example/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/inverted risk.*60.*debt.*80/i)).toBeInTheDocument();
    expect(screen.getAllByText(/12\.5%/).length).toBeGreaterThan(0);
    expect(screen.getByText(/overall score.*70/i)).toBeInTheDocument();
    expect(
      screen.getByText(/clone an existing scenario playbook.*customize.*weight/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /back to start new/i }),
    ).toBeInTheDocument();
  });

  it("returns from help to the page that opened it", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(
      screen.getByRole("button", { name: /how simulation works/i }),
    );
    await user.click(
      screen.getByRole("button", { name: /back to scenario designer/i }),
    );

    expect(window.location.pathname).toBe("/scenario-designer");
    expect(
      screen.getByRole("heading", { name: /question library/i }),
    ).toBeInTheDocument();
  });

  it("keeps help and back actions paired in every designer sub-page header", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(
      screen.getByRole("button", { name: /clone scenario silicon horizon/i }),
    );

    const help = screen.getByRole("button", {
      name: /how simulation works/i,
    });
    const back = screen.getByRole("button", {
      name: /back to scenario designer/i,
    });
    expect(help.parentElement).toBe(back.parentElement);
    expect(back.previousElementSibling).toBe(help);
  });

  it("puts back navigation last in the in-run header actions", async () => {
    const user = userEvent.setup();
    render(<App />);

    await startSession(user);
    const back = screen.getByRole("button", { name: /back to start new/i });
    const actions = back.parentElement as HTMLElement;

    expect(
      within(actions)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Save Progress", "Back to Start New"]);
  });

  it("shows a rise in risk exposure as an unfavorable change", async () => {
    // This seed's opening question offers an option that raises risk exposure.
    const seed = "seed-1";
    vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue(
      seed as ReturnType<typeof crypto.randomUUID>,
    );
    const scenario = builtInScenarios.find(
      (candidate) => candidate.id === siliconHorizonScenario.id,
    )!;
    const start = beginSimulation(
      createSimulation(
        scenario,
        calibrateConfigForScenario(
          createConfigPreset("balanced", "learning"),
          scenario,
        ),
        { seed },
      ),
    );
    const riskRaising = resolveScenarioRound(scenario, start, 0).options.find(
      (option) =>
        submitDecision(start, scenario, {
          optionId: option.id,
          rationale: "Probing which option raises risk exposure.",
        }).lastConsequence?.appliedEffects.some(
          (effect) => effect.metric === "riskExposure" && effect.delta > 0,
        ),
    );
    expect(riskRaising).toBeDefined();

    const user = userEvent.setup();
    render(<App />);
    await chooseSiliconHorizon(user);
    await startSession(user);
    await submitRound(
      user,
      new RegExp(riskRaising!.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    );

    const changes = screen
      .getByRole("heading", { name: /what changed/i })
      .closest("section")!;
    expect(within(changes).getByText("Risk exposure").closest(".effect")).toHaveClass(
      "negative",
    );
  });

  it("warns without blocking when a threshold is outside the scenario recommendation", async () => {
    const user = userEvent.setup();
    render(<App />);

    await completeSetup(user);
    await user.clear(screen.getByLabelText(/success threshold/i));
    await user.type(screen.getByLabelText(/success threshold/i), "99");

    expect(
      screen.getByText(/success threshold.*recommended/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /launch simulation/i }),
    ).toBeEnabled();
  });

  it("groups the question library by decision stage", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);

    const stageOne = screen.getByRole("region", {
      name: /stage 1: set the transformation ambition/i,
    });
    const stageTwo = screen.getByRole("region", {
      name: /stage 2: scale the first wins/i,
    });

    expect(
      within(stageOne).getByRole("button", {
        name: /^view details for set the transformation ambition$/i,
      }),
    ).toBeInTheDocument();
    expect(
      within(stageOne).queryByRole("button", {
        name: /^view details for scale the first wins$/i,
      }),
    ).not.toBeInTheDocument();
    expect(
      within(stageTwo).getByRole("button", {
        name: /^view details for scale the first wins$/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("region", { name: /stage \d:/i }),
    ).toHaveLength(5);
  });

  it("exposes only read-only actions for built-in questions", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);

    const stageOne = screen.getByRole("region", {
      name: /stage 1: set the transformation ambition/i,
    });
    expect(
      within(stageOne).getAllByRole("button", { name: /^view details for /i })
        .length,
    ).toBeGreaterThan(0);
    expect(
      within(stageOne).queryByRole("button", { name: /^clone /i }),
    ).not.toBeInTheDocument();
    expect(
      within(stageOne).queryByRole("button", { name: /new version/i }),
    ).not.toBeInTheDocument();
    expect(
      within(stageOne).queryByRole("button", { name: /edit draft/i }),
    ).not.toBeInTheDocument();
    expect(
      within(stageOne).queryByRole("button", { name: /^delete question/i }),
    ).not.toBeInTheDocument();
  });

  it("opens a read-only detail view for a built-in question", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(
      screen.getByRole("button", {
        name: /^view details for set the transformation ambition$/i,
      }),
    );

    const dialog = screen.getByRole("dialog", { name: /question details/i });
    expect(
      within(dialog).getByRole("heading", {
        name: /set the transformation ambition/i,
      }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/situation briefing/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/strategic tension/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/^evidence$/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/decision choices/i)).toBeInTheDocument();
    expect(within(dialog).getAllByText(/framework/i).length).toBeGreaterThan(0);
    expect(within(dialog).getAllByText(/coaching/i).length).toBeGreaterThan(0);
    expect(
      within(dialog).getAllByText(/practical action/i).length,
    ).toBeGreaterThan(0);
    expect(
      within(dialog).queryByRole("button", { name: /publish question/i }),
    ).not.toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: /close/i }));
    expect(
      screen.queryByRole("dialog", { name: /question details/i }),
    ).not.toBeInTheDocument();
  });

  it("moves question creation from the hero into a saved custom scenario", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);

    expect(
      screen.queryByRole("button", { name: /create new question/i }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Fab Ops Lab");
    await user.click(screen.getByRole("button", { name: /publish scenario/i }));

    await user.click(
      screen.getByRole("button", { name: /create question for fab ops lab/i }),
    );

    expect(
      screen.getByRole("heading", { name: /purpose and placement/i }),
    ).toBeInTheDocument();
  });

  it("drops the base-scenario dropdown from the picker", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );
    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });

    expect(
      within(picker).queryByRole("combobox", { name: /base scenario/i }),
    ).not.toBeInTheDocument();
    expect(
      within(picker).queryByText(/start from scratch/i),
    ).not.toBeInTheDocument();
  });

  it("reduces the picker to selection once a scenario is open", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /select scenario/i }));
    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });

    expect(
      within(picker).queryByRole("button", { name: /new scenario/i }),
    ).not.toBeInTheDocument();
    expect(
      within(picker).getByRole("button", { name: /^cancel$/i }),
    ).toBeInTheDocument();
  });

  it("leaves the designer from the first picker without choosing a scenario", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );
    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });
    await user.click(
      within(picker).getByRole("button", { name: /back to simulator/i }),
    );

    expect(window.location.pathname).toBe("/");
    expect(
      screen.queryByRole("dialog", { name: /choose a scenario/i }),
    ).not.toBeInTheDocument();
  });

  it("starts a scenario from the first picker without choosing a base", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );
    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });
    await user.click(
      within(picker).getByRole("button", { name: /new scenario/i }),
    );
    await user.click(
      screen.getByRole("button", { name: /start from scratch/i }),
    );

    expect(screen.getAllByLabelText(/stage \d+ title/i)).toHaveLength(2);
    expect(screen.getByLabelText(/executive mandate/i)).toHaveValue("");
  });

  it("separates cloning a template from starting a blank scenario", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);

    expect(
      screen.getByRole("button", { name: /clone scenario silicon horizon/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^create scenario$/i }),
    ).not.toBeInTheDocument();

    await openBlankScenarioChoice(user);
    expect(
      screen.getByRole("button", { name: /start from scratch/i }),
    ).toBeInTheDocument();
  });

  it("leads with the AI path and demotes building from scratch", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await openBlankScenarioChoice(user);
    const dialog = screen.getByRole("dialog", { name: /how would you like/i });
    const actions = within(dialog).getAllByRole("button");

    expect(actions[0]).toHaveAccessibleName(/autogenerate with ai help/i);
    expect(actions[0]).toHaveClass("build-choice", "primary");
    const scratch = within(dialog).getByRole("button", {
      name: /start from scratch/i,
    });
    expect(scratch).toHaveClass("build-choice");
    expect(scratch).not.toHaveClass("primary");
  });

  it("creates a blank scenario with empty stages", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);

    expect(screen.getAllByLabelText(/stage \d+ title/i)).toHaveLength(2);
    expect(
      screen.getAllByText(
        /add at least one question to make this stage playable/i,
      ),
    ).toHaveLength(2);
  });

  it("inherits no narrative from the built-in scenario it was started from", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);

    expect(screen.getByLabelText(/scenario summary/i)).toHaveValue("");
    expect(screen.getByLabelText(/executive mandate/i)).toHaveValue("");
    expect(screen.getByLabelText(/known constraints/i)).toHaveValue("");
    expect(screen.getByLabelText(/^industry/i)).toHaveValue("");
    expect(
      screen.queryByText(/export-controlled data/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByDisplayValue(/export-control sensitivity/i),
    ).not.toBeInTheDocument();
  });

  it("offers no built-in questions to a scenario started from scratch", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);

    expect(
      screen.queryByText(/break the ai capacity deadlock/i),
    ).not.toBeInTheDocument();
  });

  // Regression: blank and AI-imported scenarios used to name every stage
  // "stage-N", so a new scenario's Stage 1 offered every question ever
  // published against a "stage-1" anywhere in the library.
  it("offers no questions authored in an unrelated scenario to a from-scratch scenario", async () => {
    seedLibraryQuestion("stage-1", "Shadow AI Code Generation");
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);

    const stageOnePool = screen.getByRole("combobox", {
      name: /add question to stage 1/i,
    });
    expect(
      within(stageOnePool).queryByRole("option", {
        name: /shadow ai code generation/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("keeps a from-scratch stage pool empty apart from its placeholder", async () => {
    seedLibraryQuestion("stage-1", "Shadow AI Code Generation");
    seedLibraryQuestion("stage-2", "Policy Enforcement");
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);

    [1, 2].forEach((stageNumber) => {
      const pool = screen.getByRole("combobox", {
        name: new RegExp(`add question to stage ${stageNumber}`, "i"),
      });
      expect(within(pool).getAllByRole("option")).toHaveLength(1);
    });
  });

  // Stage ids are design-scoped, so a stage's own picker only offers its own
  // questions. Reuse across scenarios is deliberate and names its source.
  it("reuses a question from another scenario in a from-scratch stage", async () => {
    // Authored against an unrelated stage id, so only the reuse path can reach
    // it — the stage's own picker matches on stage id alone.
    seedLibraryQuestion("unrelated-stage", "Vendor Lock-In Escape Hatch");
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);
    await user.click(
      screen.getByRole("button", { name: /reuse a question in stage 1/i }),
    );

    const dialog = screen.getByRole("dialog", { name: /reuse a question/i });
    await user.type(
      within(dialog).getByRole("combobox"),
      "Vendor Lock-In Escape Hatch",
    );
    await user.click(
      within(dialog).getByRole("option", {
        name: /vendor lock-in escape hatch/i,
      }),
    );

    expect(
      screen.getByRole("button", {
        name: /remove vendor lock-in escape hatch from stage 1/i,
      }),
    ).toBeInTheDocument();
  });

  // A built-in question from a pack other than the one being authored is only
  // in the reuse pool, never the workspace's own library — so the stage list
  // has to resolve pinned refs against everything, not just the base scenario.
  it("shows a reused built-in question from another pack in the stage list", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);
    await user.click(
      screen.getByRole("button", { name: /reuse a question in stage 1/i }),
    );

    const dialog = screen.getByRole("dialog", { name: /reuse a question/i });
    await user.type(
      within(dialog).getByRole("combobox"),
      "Break the AI capacity deadlock",
    );
    await user.click(
      within(dialog).getAllByRole("option", {
        name: /break the ai capacity deadlock/i,
      })[0],
    );

    expect(
      screen.getByRole("button", {
        name: /remove break the ai capacity deadlock from stage 1/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        /select at least one question for "decision stage 1"/i,
      ),
    ).not.toBeInTheDocument();
  });

  // Regression: the library panel grouped questions by the base scenario's
  // stages only. A from-scratch or AI-imported scenario is parented to the
  // stageless blank canvas, so its questions were listed nowhere at all even
  // though they were saved and the scenario was playable.
  it("lists a from-scratch scenario's questions in the question library", async () => {
    seedBlankDesign("Harbor Lab", ["Shadow AI Code Generation"]);
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user, /harbor lab/i);

    const stage = screen.getByRole("region", {
      name: /stage 1: opening move · harbor lab/i,
    });
    expect(
      within(stage).getByRole("heading", {
        name: /shadow ai code generation/i,
      }),
    ).toBeInTheDocument();
  });

  // Materializing a design resolves its pinned refs against a library. If that
  // library excludes borrowed questions the scenario silently fails to build
  // and disappears from the simulator, so this asserts it is really playable.
  it("plays a published scenario assembled from borrowed questions", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Borrowed Lab");

    for (const [stage, title] of [
      [1, "Break the AI capacity deadlock"],
      [2, "Contain an intellectual-property exposure"],
    ] as const) {
      await user.click(
        screen.getByRole("button", {
          name: new RegExp(`reuse a question in stage ${stage}`, "i"),
        }),
      );
      const dialog = screen.getByRole("dialog", { name: /reuse a question/i });
      await user.type(within(dialog).getByRole("combobox"), title);
      await user.click(
        within(dialog).getAllByRole("option", {
          name: new RegExp(title, "i"),
        })[0],
      );
    }

    await user.click(
      screen.getByRole("button", { name: /publish scenario/i }),
    );
    await user.click(
      screen.getByRole("button", { name: /back to simulator/i }),
    );

    expect(
      within(screen.getByRole("combobox", { name: /scenario/i })).getByRole(
        "option",
        { name: /borrowed lab/i },
      ),
    ).toBeInTheDocument();
  }, 30_000);

  it("satisfies a stage's publish requirement with a reused question", async () => {
    seedLibraryQuestion("unrelated-stage", "Vendor Lock-In Escape Hatch");
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);
    await user.click(
      screen.getByRole("button", { name: /reuse a question in stage 1/i }),
    );
    const dialog = screen.getByRole("dialog", { name: /reuse a question/i });
    await user.type(
      within(dialog).getByRole("combobox"),
      "Vendor Lock-In Escape Hatch",
    );
    await user.click(
      within(dialog).getByRole("option", {
        name: /vendor lock-in escape hatch/i,
      }),
    );

    // Only stage 2 is still outstanding.
    expect(
      screen.getAllByText(/select at least one question for/i),
    ).toHaveLength(1);
    expect(
      screen.getByText(/select at least one question for "decision stage 2"/i),
    ).toBeInTheDocument();
  });

  it("names the scenario a reusable question comes from", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);
    await user.click(
      screen.getByRole("button", { name: /reuse a question in stage 1/i }),
    );

    const dialog = screen.getByRole("dialog", { name: /reuse a question/i });
    await user.type(
      within(dialog).getByRole("combobox"),
      "Respond to a model incident",
    );

    expect(
      within(dialog).getAllByRole("option", {
        name: /silicon horizon/i,
      }).length,
    ).toBeGreaterThan(0);
  });

  it("stops offering a reused question the stage already pins", async () => {
    seedLibraryQuestion("unrelated-stage", "Vendor Lock-In Escape Hatch");
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);

    const openReuse = async () => {
      await user.click(
        screen.getByRole("button", { name: /reuse a question in stage 1/i }),
      );
      const dialog = screen.getByRole("dialog", { name: /reuse a question/i });
      await user.type(
        within(dialog).getByRole("combobox"),
        "Vendor Lock-In Escape Hatch",
      );
      return dialog;
    };

    const first = await openReuse();
    await user.click(
      within(first).getByRole("option", {
        name: /vendor lock-in escape hatch/i,
      }),
    );

    const second = await openReuse();
    expect(
      within(second).queryByRole("option", {
        name: /vendor lock-in escape hatch/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("closes the reuse dialog with Escape", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);
    await user.click(
      screen.getByRole("button", { name: /reuse a question in stage 1/i }),
    );
    expect(
      screen.getByRole("dialog", { name: /reuse a question/i }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");

    expect(
      screen.queryByRole("dialog", { name: /reuse a question/i }),
    ).not.toBeInTheDocument();
  });

  // Regression: questions whose stage id matches no stage of the open scenario
  // were listed nowhere, so orphans left behind by a deleted or re-imported
  // scenario could not be seen or removed at all.
  it("surfaces questions no scenario uses, whatever stage they were authored in", async () => {
    seedLibraryQuestion("stage-4", "Orphaned Import Question");
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    const unused = screen.getByRole("region", {
      name: /questions no scenario uses/i,
    });

    expect(
      within(unused).getByText(/orphaned import question/i),
    ).toBeInTheDocument();
  });

  it("distinguishes same-titled unused questions by when they were created", async () => {
    seedLibraryQuestion("stage-4", "Duplicated Question", {
      questionId: "first-copy",
      createdAt: "2026-07-26T04:39:31.876Z",
    });
    seedLibraryQuestion("stage-4", "Duplicated Question", {
      questionId: "second-copy",
      createdAt: "2026-07-26T05:28:09.868Z",
    });
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    const unused = screen.getByRole("region", {
      name: /questions no scenario uses/i,
    });

    expect(
      within(unused).getAllByText(/duplicated question/i),
    ).toHaveLength(2);
    // The timestamps are what tell two identical questions apart.
    expect(
      within(unused).getByText(/created 26 jul 2026, 04:39 utc/i),
    ).toBeInTheDocument();
    expect(
      within(unused).getByText(/created 26 jul 2026, 05:28 utc/i),
    ).toBeInTheDocument();
  });

  it("deletes an unused question from the library", async () => {
    seedLibraryQuestion("stage-4", "Orphaned Import Question");
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    const unused = screen.getByRole("region", {
      name: /questions no scenario uses/i,
    });
    await user.click(
      within(unused).getByRole("button", {
        name: /delete orphaned import question/i,
      }),
    );
    await user.click(
      screen.getByRole("button", { name: /delete question/i }),
    );

    // The section disappears with its last question. The title still occurs in
    // the confirmation status message, so the region is what to assert on.
    expect(
      screen.queryByRole("region", { name: /questions no scenario uses/i }),
    ).not.toBeInTheDocument();
  });

  it("leaves a question a scenario still uses out of the unused list", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(
      screen.getByRole("button", { name: /clone scenario silicon horizon/i }),
    );
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Uses Everything");
    await user.click(
      screen.getByRole("button", { name: /publish scenario/i }),
    );

    expect(
      screen.queryByRole("region", { name: /questions no scenario uses/i }),
    ).not.toBeInTheDocument();
  });

  it("blocks publishing until every stage has a question", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);

    expect(
      screen.getByRole("button", { name: /publish scenario/i }),
    ).toBeDisabled();
    // One unmet requirement per empty stage, named so the author knows which.
    expect(
      screen.getAllByText(/select at least one question for/i),
    ).toHaveLength(2);
    expect(screen.getByText(/2 items left before/i)).toBeInTheDocument();
  });

  it("hides the usage chip while only one scenario uses a question", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);

    // Every built-in question starts used by its own scenario and nothing
    // else, so the count carries no information worth a chip.
    expect(screen.queryAllByText(/used by 1 scenario/i)).toHaveLength(0);
  });

  it("shows the usage chip once a second scenario pins the same question", async () => {
    const user = userEvent.setup();
    const shared = siliconHorizonScenario.rounds[0];
    seedDesignPinning(shared.id);
    render(<App />);

    // The seeded design's own subtitle names its base scenario, so the picker
    // needs the industry line to tell the two options apart.
    await openDesigner(user, /silicon horizon\s*semiconductor manufacturing/i);

    // Stage 1 carries the same title as its opening round, so the row heading
    // has to be picked by level.
    const row = screen
      .getByRole("heading", { level: 4, name: shared.title })
      .closest(".library-row") as HTMLElement;
    expect(
      within(row).getByRole("button", { name: /usage for/i }),
    ).toHaveTextContent(/used by 2 scenarios/i);
  });

  it("closes the build-method dialog with Escape", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await openBlankScenarioChoice(user);
    expect(
      screen.getByRole("dialog", { name: /how would you like/i }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");

    expect(
      screen.queryByRole("dialog", { name: /how would you like/i }),
    ).not.toBeInTheDocument();
  });

  it("groups the build-method dialog's cancel with its other actions", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await openBlankScenarioChoice(user);
    const dialog = screen.getByRole("dialog", { name: /how would you like/i });

    expect(
      within(dialog).getByRole("button", { name: /cancel/i }),
    ).toHaveClass("secondary-button");
    expect(
      within(dialog)
        .getByRole("button", { name: /cancel/i })
        .closest(".confirmation-actions"),
    ).not.toBeNull();
  });

  it("creates a question for a saved from-scratch scenario with empty content", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Blank Run");
    await user.click(screen.getByRole("button", { name: /save draft/i }));

    await user.click(
      screen.getByRole("button", { name: /create question for blank run/i }),
    );

    expect(screen.getByLabelText(/question title/i)).toHaveValue("");
    expect(screen.getByLabelText(/decision prompt/i)).toHaveValue("");
  });

  it("offers an AI-assisted path that generates a prompt", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await openBlankScenarioChoice(user);
    await user.click(
      screen.getByRole("button", { name: /autogenerate with ai help/i }),
    );

    expect(
      screen.getByRole("heading", { name: /draft a scenario with ai/i }),
    ).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/scenario description/i),
      "A bank scaling AI in fraud detection.",
    );

    const questionsPerStage = screen.getByLabelText(
      /number of questions per stage/i,
    );
    expect(questionsPerStage).toHaveValue(4);
    await user.clear(questionsPerStage);
    await user.type(questionsPerStage, "6");

    await user.click(screen.getByRole("button", { name: /generate prompt/i }));

    const prompt = screen.getByDisplayValue(/You are an expert designer/);
    expect(prompt).toHaveDisplayValue(/valueOutlook/);
    expect(prompt).toHaveDisplayValue(
      /A bank scaling AI in fraud detection\./,
    );
    expect(prompt).toHaveDisplayValue(/6 questions/);
    expect(
      screen.getByRole("button", { name: /copy prompt/i }),
    ).toBeInTheDocument();
  });

  it("imports a thin AI scenario and says where it falls short of the built-ins", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await openBlankScenarioChoice(user);
    await user.click(
      screen.getByRole("button", { name: /autogenerate with ai help/i }),
    );

    const option = (title: string) => ({
      title,
      summary: `${title} summary that is descriptive enough.`,
      tradeoff: `${title} tradeoff.`,
      budgetCost: 5_000_000,
      effects: [
        { metric: "valueOutlook", delta: 8 },
        { metric: "riskExposure", delta: 3 },
      ],
      framework: "Value realization",
      coaching: "This is why the choice matters for the transformation.",
      action: "The concrete next step the leader should take.",
    });
    const question = (title: string) => ({
      title,
      decision: `Decide how to handle ${title}.`,
      tension: "Speed versus control",
      stakeholder: "CEO",
      briefing: `A detailed situation briefing for ${title}.`,
      evidence: [
        {
          type: "brief",
          title: "Board mandate",
          summary: "Show measurable value inside 12 months.",
          detail: "The board expects quarterly evidence of value.",
        },
      ],
      options: [option("Focused bet"), option("Broad portfolio")],
    });

    await user.click(screen.getByLabelText(/generated scenario json/i));
    await user.paste(
      JSON.stringify({
        title: "Thin Scenario",
        summary: "Every option does the same thing and nothing lands later.",
        stages: [
          { title: "Set the ambition", questions: [question("the ambition")] },
          { title: "Scale the wins", questions: [question("scaling")] },
        ],
      }),
    );
    await user.click(
      screen.getByRole("button", { name: /import & create draft/i }),
    );

    const report = await screen.findByRole("region", {
      name: /quality check/i,
    });
    expect(report).toHaveTextContent(/second-order consequence/i);
    expect(report).toHaveTextContent(/workforceTrust/);

    await user.click(
      within(report).getByRole("button", { name: /copy fixes for your ai/i }),
    );
    const message = await navigator.clipboard.readText();
    expect(message).toMatch(/second-order consequence/i);
    expect(message).toMatch(/complete corrected JSON/i);
  });

  it("lets an author send blocking import errors back to the AI too", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await openBlankScenarioChoice(user);
    await user.click(
      screen.getByRole("button", { name: /autogenerate with ai help/i }),
    );
    const broken = structuredClone(SCENARIO_BLUEPRINT_EXAMPLE);
    (broken.stages[1].memory as { theme: string }).theme = "vibes";
    await user.click(screen.getByLabelText(/generated scenario json/i));
    await user.paste(JSON.stringify(broken));
    await user.click(
      screen.getByRole("button", { name: /import & create draft/i }),
    );
    await user.click(
      await screen.findByRole("button", { name: /copy fixes for your ai/i }),
    );

    const message = await navigator.clipboard.readText();
    expect(message).toMatch(/memory theme must be one of/);
    expect(message).toContain('"marks"');
  });

  it("says an import passed when it follows every rule", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await openBlankScenarioChoice(user);
    await user.click(
      screen.getByRole("button", { name: /autogenerate with ai help/i }),
    );
    await user.click(screen.getByLabelText(/generated scenario json/i));
    await user.paste(JSON.stringify(SCENARIO_BLUEPRINT_EXAMPLE));
    await user.click(
      screen.getByRole("button", { name: /import & create draft/i }),
    );

    expect(await screen.findByText(/it passed the quality check/i)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /quality check/i })).toBeNull();
  });

  it("folds the optional scenario framing into the AI prompt", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await openBlankScenarioChoice(user);
    await user.click(
      screen.getByRole("button", { name: /autogenerate with ai help/i }),
    );

    await user.type(
      screen.getByLabelText(/scenario description/i),
      "A hospital network adopting clinical AI.",
    );
    await user.type(
      screen.getByLabelText(/scenario name/i),
      "Ward Zero",
    );
    await user.type(
      screen.getByLabelText(/executive mandate/i),
      "Cut diagnostic turnaround by 30% in a year.",
    );
    await user.type(
      screen.getByLabelText(/known constraints/i),
      "Fragmented EHR data\nClinician skepticism",
    );
    await user.click(screen.getByRole("button", { name: /generate prompt/i }));

    const prompt = screen.getByDisplayValue(/You are an expert designer/);
    expect(prompt).toHaveDisplayValue(/Ward Zero/);
    expect(prompt).toHaveDisplayValue(
      /Cut diagnostic turnaround by 30% in a year\./,
    );
    expect(prompt).toHaveDisplayValue(/Fragmented EHR data/);
    expect(prompt).toHaveDisplayValue(/Clinician skepticism/);
  });

  it("leaves the AI prompt free of framing lines that were not filled in", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await openBlankScenarioChoice(user);
    await user.click(
      screen.getByRole("button", { name: /autogenerate with ai help/i }),
    );
    await user.type(
      screen.getByLabelText(/scenario description/i),
      "A utility modernizing grid operations.",
    );
    await user.click(screen.getByRole("button", { name: /generate prompt/i }));

    const prompt = screen.getByDisplayValue(/You are an expert designer/);
    expect(prompt).not.toHaveDisplayValue(/Executive mandate to honor/);
    expect(prompt).not.toHaveDisplayValue(/Known constraints to respect/);
  });

  it("creates a new question for a stage from inside the builder", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await startFromScratch(user);
    await user.click(
      screen.getByRole("button", { name: /create question for stage 1/i }),
    );

    expect(
      screen.getByRole("heading", { name: /purpose and placement/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/question title/i)).toHaveValue("");
    expect(
      screen.queryByRole("combobox", { name: /decision stage/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Decision stage 1")).toBeInTheDocument();
  });

  it("only offers a stage its own questions in the picker", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(
      screen.getByRole("button", { name: /clone scenario silicon horizon/i }),
    );

    await user.click(
      screen.getByRole("button", {
        name: /remove break the ai capacity deadlock from stage 1/i,
      }),
    );

    const stageOnePicker = screen.getByRole("combobox", {
      name: /add question to stage 1/i,
    });
    expect(
      within(stageOnePicker).getByRole("option", {
        name: /break the ai capacity deadlock/i,
      }),
    ).toBeInTheDocument();
    expect(
      within(stageOnePicker).queryByRole("option", {
        name: /scale the first wins/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("shows how many scenarios use a question and lists them on hover", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Fab Leaders Lab");
    await user.click(
      screen.getByRole("button", { name: /publish scenario/i }),
    );

    const usage = screen.getByRole("button", {
      name: /usage for set the transformation ambition version 1/i,
    });
    expect(usage).toHaveTextContent(/used by 2 scenarios/i);

    await user.hover(usage);

    const details = screen.getByRole("tooltip", {
      name: /scenarios using set the transformation ambition/i,
    });
    expect(within(details).getByText("Silicon Horizon")).toBeInTheDocument();
    expect(within(details).getByText("Fab Leaders Lab")).toBeInTheDocument();
  });

  it("requires confirmation before deleting an unused custom question", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Fab Ops Lab");
    await user.click(screen.getByRole("button", { name: /publish scenario/i }));

    await user.click(
      screen.getByRole("button", { name: /create question for fab ops lab/i }),
    );
    await user.clear(screen.getByLabelText(/question title/i));
    await user.type(screen.getByLabelText(/question title/i), "Fab Opening");
    await user.click(screen.getByRole("button", { name: /save draft/i }));

    const usage = screen.getByRole("button", {
      name: /usage for fab opening version 1/i,
    });
    expect(usage).toHaveTextContent(/unused/i);
    await user.hover(usage);
    expect(
      screen.getByRole("tooltip", {
        name: /scenarios using fab opening/i,
      }),
    ).toHaveTextContent(/not used by any scenario/i);

    const deleteAction = screen.getByRole("button", {
      name: /delete fab opening version 1/i,
    });
    await user.click(deleteAction);

    const warning = screen.getByRole("dialog", {
      name: /delete unused question/i,
    });
    expect(warning).toHaveTextContent(/cannot be undone/i);
    await user.click(
      within(warning).getByRole("button", { name: /cancel/i }),
    );
    expect(
      screen.getByRole("heading", { name: "Fab Opening" }),
    ).toBeInTheDocument();

    await user.click(deleteAction);
    await user.click(
      screen.getByRole("button", { name: /^delete question$/i }),
    );

    expect(
      screen.queryByRole("heading", { name: "Fab Opening" }),
    ).not.toBeInTheDocument();
  });

  it("guides an author through creating and publishing a question safely", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);

    expect(
      screen.getByRole("heading", { name: /scenario designer/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/question library/i)).toBeInTheDocument();
    expect(screen.getAllByText(/version 1/i).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Authoring Lab");
    await user.click(screen.getByRole("button", { name: /publish scenario/i }));

    await user.click(
      screen.getByRole("button", {
        name: /create question for authoring lab/i,
      }),
    );

    // Step 1 — purpose and placement. A new question starts genuinely empty.
    expect(
      screen.getByRole("heading", { name: /purpose and placement/i }),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText(/question title/i), "My Opening");
    await user.type(
      screen.getByLabelText(/decision prompt/i),
      "Where do we place the first bet?",
    );
    await user.type(screen.getByLabelText(/primary stakeholder/i), "The CEO");
    await user.click(screen.getByRole("button", { name: /next step/i }));

    // Step 2 — situation and tension.
    await user.type(
      screen.getByLabelText(/situation briefing/i),
      "The board wants a decision this quarter.",
    );
    await user.type(
      screen.getByLabelText(/strategic tension/i),
      "Speed versus control",
    );
    await user.click(screen.getByRole("button", { name: /next step/i }));

    // Step 3 — evidence.
    await user.type(screen.getByLabelText(/^title$/i), "Board note");
    await user.type(screen.getByLabelText(/^summary$/i), "What the board said");
    await user.type(screen.getByLabelText(/^detail$/i), "The full board note.");
    await user.click(screen.getByRole("button", { name: /next step/i }));

    // Step 4 — decision choices. Two blank choices are the floor, so there is
    // nothing to remove until a third is added.
    expect(
      screen.queryAllByRole("button", { name: /remove decision choice/i }),
    ).toHaveLength(0);
    expect(
      screen.getByText(/two choices remain.*add another choice/i),
    ).toBeInTheDocument();

    const choiceTitles = () => screen.getAllByLabelText(/choice title/i);
    await user.type(choiceTitles()[0], "Alpha path");
    await user.type(choiceTitles()[1], "Beta path");
    await user.click(
      screen.getByRole("button", { name: /add decision choice/i }),
    );
    expect(
      screen.getAllByRole("button", { name: /remove decision choice/i }),
    ).toHaveLength(3);
    await user.type(choiceTitles()[2], "Gamma path");

    await user.click(
      screen.getByRole("button", { name: /remove decision choice 1/i }),
    );
    expect(screen.queryByDisplayValue("Alpha path")).not.toBeInTheDocument();
    expect(screen.getByDisplayValue("Beta path")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Gamma path")).toBeInTheDocument();
    expect(
      screen.queryAllByRole("button", { name: /remove decision choice/i }),
    ).toHaveLength(0);

    for (const [index, label] of ["Beta path", "Gamma path"].entries()) {
      await user.type(
        screen.getAllByLabelText(/^summary$/i)[index],
        `${label} summary`,
      );
      await user.type(
        screen.getAllByLabelText(/tradeoff/i)[index],
        `${label} tradeoff`,
      );
    }
    await user.click(screen.getByRole("button", { name: /next step/i }));

    // Step 5 — consequences. The surviving choices carry across steps.
    expect(
      screen.getByRole("group", { name: /beta path/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: /gamma path/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: /alpha path/i }),
    ).not.toBeInTheDocument();
    // A choice added mid-flow arrives with no consequences of its own.
    const gammaValueOutlook = screen.getAllByLabelText(/value outlook/i)[1];
    await user.clear(gammaValueOutlook);
    await user.type(gammaValueOutlook, "4");
    await user.click(screen.getByRole("button", { name: /next step/i }));

    // Step 6 — coaching and application.
    expect(
      screen.getByRole("group", { name: /beta path/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: /alpha path/i }),
    ).not.toBeInTheDocument();
    for (const [index, label] of ["Beta path", "Gamma path"].entries()) {
      await user.type(
        screen.getAllByLabelText(/framework mapping/i)[index],
        `${label} framework`,
      );
      await user.type(
        screen.getAllByLabelText(/coaching explanation/i)[index],
        `${label} coaching`,
      );
      await user.type(
        screen.getAllByLabelText(/practical next action/i)[index],
        `${label} action`,
      );
    }
    await user.click(screen.getByRole("button", { name: /next step/i }));

    await user.click(
      screen.getByRole("button", { name: /publish question/i }),
    );

    expect(
      screen.getByRole("heading", { name: "My Opening" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/published/i).length).toBeGreaterThan(0);
  }, 40_000);

  it("keeps a draft out of the launcher until it is published", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Draft Leadership Lab");
    await user.click(
      screen.getByRole("button", { name: /save draft/i }),
    );

    expect(screen.getByText("draft", { selector: ".status-chip" })).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", {
        name: /edit draft scenario draft leadership lab/i,
      }),
    );

    expect(
      screen.getByText(
        /pinned question versions remain unchanged until you save this configuration/i,
      ),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /publish scenario/i }),
    );
    await user.click(
      screen.getByRole("button", { name: /back to simulator/i }),
    );

    expect(
      within(screen.getByRole("combobox", { name: /scenario/i })).getByRole(
        "option",
        { name: "Draft Leadership Lab (Semiconductor Manufacturing)" },
      ),
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("combobox", { name: /scenario/i }),
      ).getByRole("group", { name: /custom scenarios/i }),
    ).toBeInTheDocument();
  });

  it("creates a draft version or independent clone from a published scenario", async () => {
    const user = userEvent.setup();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Versioned Lab");
    await user.click(
      screen.getByRole("button", { name: /publish scenario/i }),
    );

    await user.click(
      screen.getByRole("button", {
        name: /create new version of versioned lab/i,
      }),
    );
    expect(screen.getByText(/version 2 draft/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /cancel/i }));

    await user.click(
      screen.getByRole("button", { name: /clone scenario versioned lab/i }),
    );
    expect(screen.getByLabelText(/scenario name/i)).toHaveValue(
      "Versioned Lab Copy",
    );
    expect(screen.getByText(/version 1 draft/i)).toBeInTheDocument();
  });

  it("deactivates and permanently deletes a custom scenario without deleting questions", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Retired Lab");
    await user.click(
      screen.getByRole("button", { name: /publish scenario/i }),
    );

    await user.click(
      screen.getByRole("button", {
        name: /deactivate scenario retired lab/i,
      }),
    );
    expect(screen.getByText("inactive", { selector: ".status-chip" })).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: /delete scenario retired lab/i,
      }),
    );
    const warning = screen.getByRole("dialog", {
      name: /permanently delete scenario/i,
    });
    expect(warning).toHaveTextContent(/questions will not be deleted/i);
    expect(warning).toHaveTextContent(/previous play history will remain/i);
    await user.click(
      within(warning).getByRole("button", { name: /delete scenario/i }),
    );

    expect(screen.queryByRole("heading", { name: "Retired Lab" })).not.toBeInTheDocument();
    // Level 4 is the question row; stage 1 shares this title at level 3.
    expect(
      screen.getByRole("heading", {
        level: 4,
        name: "Set the transformation ambition",
      }),
    ).toBeInTheDocument();
  });

  it("captures evidence, rationale, and consequences in Learning Mode", async () => {
    // Which metrics move depends on the question drawn, so pin the mix.
    vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue(
      "00000000-0000-4000-8000-000000000001",
    );
    const user = userEvent.setup();
    render(<App />);
    await startSession(user);

    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /what you know/i })).toBeInTheDocument();
    expect(screen.getByText(/coach's lens/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^confidence$/i)).not.toBeInTheDocument();

    await submitRound(user);

    expect(
      within(screen.getByRole("region", { name: /how the executives reacted/i })).getAllByRole("figure").length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(/learning coach/i)).toBeInTheDocument();
    expect(screen.getByText(/value outlook/i)).toBeInTheDocument();
  });

  it("explains how every simulation metric is measured and interpreted", async () => {
    const user = userEvent.setup();
    render(<App />);
    await startSession(user);

    expect(
      screen.getAllByRole("button", { name: /metric information/i }),
    ).toHaveLength(8);

    await user.click(
      screen.getByRole("button", {
        name: /risk exposure metric information/i,
      }),
    );

    const explanation = screen.getByRole("tooltip", {
      name: /risk exposure/i,
    });
    expect(within(explanation).getByText(/how it is measured/i)).toBeInTheDocument();
    expect(within(explanation).getByText(/^high$/i)).toBeInTheDocument();
    expect(within(explanation).getByText(/^low$/i)).toBeInTheDocument();
    expect(within(explanation).getByText(/lower is healthier/i)).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: /risk exposure/i }),
    ).toHaveClass("inverse");
    expect(
      screen.getByRole("progressbar", { name: /value outlook/i }),
    ).not.toHaveClass("inverse");
  });

  it("hides hints and post-decision coaching in Assessment Mode", async () => {
    const user = userEvent.setup();
    render(<App />);
    await startSession(user, "assessment");

    expect(screen.queryByText(/coach's lens/i)).not.toBeInTheDocument();
    await submitRound(user);

    expect(screen.queryByText(/learning coach/i)).not.toBeInTheDocument();
  });

  it("tells the player the run did not save when the device is full", async () => {
    const user = userEvent.setup();
    render(<App />);
    await startSession(user);
    await submitRound(user);
    await user.click(screen.getByRole("button", { name: /continue to stage 2/i }));

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("exceeded the quota", "QuotaExceededError");
    });
    await user.click(screen.getByRole("button", { name: /save progress/i }));

    expect(screen.getByText(/storage is full/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/progress saved on this device/i),
    ).not.toBeInTheDocument();
  });

  it("saves an in-progress run and resumes it at the same round", async () => {
    const user = userEvent.setup();
    const firstRender = render(<App />);
    await chooseSiliconHorizon(user);
    await startSession(user);
    await submitRound(user);
    await user.click(screen.getByRole("button", { name: /continue to stage 2/i }));
    const savedQuestion = screen.getByRole("heading", { level: 1 }).textContent;
    await user.click(screen.getByRole("button", { name: /save progress/i }));

    expect(screen.getByText(/progress saved on this device/i)).toBeInTheDocument();

    firstRender.unmount();
    render(<App />);
    await user.click(
      await screen.findByRole("button", { name: /continue.*1/i }),
    );
    const inProgress = screen.getByRole("region", {
      name: /in-progress runs/i,
    });
    expect(within(inProgress).getAllByRole("article")).toHaveLength(1);
    await user.click(
      within(inProgress).getByRole("button", {
        name: /continue silicon horizon/i,
      }),
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      savedQuestion ?? "",
    );
    expect(screen.getByText(/stage 2 of 5/i)).toBeInTheDocument();
    expect(window.location.pathname).toMatch(/^\/continue\/session-/);
    await user.click(
      screen.getByRole("button", { name: /back to in-progress runs/i }),
    );
    expect(window.location.pathname).toBe("/continue");
    expect(
      screen.getByRole("region", { name: /in-progress runs/i }),
    ).toBeInTheDocument();
  });

  it("warns before leaving a run with unsaved progress", async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<App />);
    await startSession(user);

    await user.click(
      screen.getByRole("button", {
        name: /ai transformation lab\s*decision intelligence simulator/i,
      }),
    );

    expect(confirm).toHaveBeenCalledWith(
      expect.stringMatching(/unsaved changes/i),
    );
    expect(
      screen.getByRole("button", { name: /save progress/i }),
    ).toBeInTheDocument();
  });

  it("warns before leaving an unsaved scenario-designer draft", async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /clone scenario silicon horizon/i }));
    await user.clear(screen.getByLabelText(/scenario name/i));
    await user.type(screen.getByLabelText(/scenario name/i), "Guard Lab");
    await user.click(screen.getByRole("button", { name: /publish scenario/i }));

    await user.click(
      screen.getByRole("button", { name: /create question for guard lab/i }),
    );
    await user.clear(screen.getByLabelText(/question title/i));
    await user.type(screen.getByLabelText(/question title/i), "New decision");
    await user.click(
      screen.getByRole("button", { name: /back to scenario designer/i }),
    );

    expect(confirm).toHaveBeenCalledWith(
      expect.stringMatching(/unsaved changes/i),
    );
    expect(screen.getByLabelText(/question title/i)).toHaveValue("New decision");
  });

  it("requires confirmation before discarding an in-progress run", async () => {
    const user = userEvent.setup();
    render(<App />);
    await chooseSiliconHorizon(user);
    await startSession(user);
    await user.click(screen.getByRole("button", { name: /save progress/i }));
    await user.click(
      screen.getByRole("button", {
        name: /ai transformation lab\s*decision intelligence simulator/i,
      }),
    );
    await user.click(screen.getByRole("button", { name: /continue.*1/i }));

    await user.click(
      screen.getByRole("button", { name: /discard silicon horizon/i }),
    );
    const warning = screen.getByRole("dialog", {
      name: /discard in-progress run/i,
    });
    expect(warning).toHaveTextContent(/cannot be resumed/i);
    await user.click(
      within(warning).getByRole("button", { name: /^discard run$/i }),
    );

    expect(
      screen.getByText(/no in-progress runs saved on this device/i),
    ).toBeInTheDocument();
    const notice = screen.getByRole("status");
    expect(notice).toHaveClass("transient-status");
    await user.click(
      within(notice).getByRole("button", { name: /dismiss notification/i }),
    );
    expect(
      screen.queryByText(/discarded the saved silicon horizon run/i),
    ).not.toBeInTheDocument();
  });

  it("completes five rounds and archives a board-ready report in previous plays", async () => {
    const user = userEvent.setup();
    render(<App />);
    await chooseSiliconHorizon(user);
    await startSession(user);

    for (let index = 0; index < 5; index += 1) {
      await submitRound(user);
      if (index < 4) {
        await user.click(
          screen.getByRole("button", {
            name: new RegExp(`continue to stage ${index + 2}`, "i"),
          }),
        );
      }
    }

    expect(
      screen.getByRole("heading", { name: /executive outcome/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/30-day priority/i)).toBeInTheDocument();
    expect(screen.getByText(/decision evidence/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /goal attainment/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/\d of 4 goals met/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/decision to reconsider/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/alternate choice/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /the same questions and all other decisions are held constant/i,
      ),
    ).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText(/decision to reconsider/i),
      "1",
    );
    await user.click(
      screen.getByRole("button", { name: /run controlled comparison/i }),
    );

    const comparison = screen.getByRole("region", {
      name: /controlled comparison result/i,
    });
    expect(within(comparison).getByText(/^original choice$/i)).toBeInTheDocument();
    expect(within(comparison).getByText(/^alternate choice$/i)).toBeInTheDocument();
    expect(within(comparison).getByText(/readiness difference/i)).toBeInTheDocument();
    expect(
      within(comparison).getByRole("button", { name: /see this replay on the readiness chart/i }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: /readiness by stage/i })).getAllByText(/^replay/i).length,
    ).toBeGreaterThan(0);

    await user.click(
      screen.getByRole("button", {
        name: /ai transformation lab\s*decision intelligence simulator/i,
      }),
    );
    expect(screen.queryByLabelText(/previous plays/i)).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /previous plays.*1/i }),
    );
    const history = screen.getByLabelText(/previous plays/i);
    expect(within(history).getByText(/completed/i)).toBeInTheDocument();
    expect(within(history).getByText(/silicon horizon/i)).toBeInTheDocument();

    await user.click(
      within(history).getByRole("button", {
        name: /delete previous play silicon horizon/i,
      }),
    );
    const deleteWarning = screen.getByRole("dialog", {
      name: /delete previous play/i,
    });
    expect(deleteWarning).toHaveTextContent(/cannot be recovered/i);
    expect(deleteWarning).toHaveTextContent(/does not delete.*scenario.*questions/i);
    await user.click(
      within(deleteWarning).getByRole("button", {
        name: /^delete previous play$/i,
      }),
    );
    expect(
      screen.getByText(/completed runs will appear here on this device/i),
    ).toBeInTheDocument();
  }, 30_000);

  it("asks the author to choose a scenario before showing the workspace", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );

    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });
    expect(picker).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /question library/i }),
    ).not.toBeInTheDocument();

    await user.click(
      within(scenarioList(picker)).getByRole("option", {
        name: /silicon horizon/i,
      }),
    );

    expect(
      screen.queryByRole("dialog", { name: /choose a scenario/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /question library/i }),
    ).toBeInTheDocument();
  });

  it("does not inherit the scenario selected for play", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: /scenario/i }),
      "saas-ai-scale",
    );
    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );

    expect(
      screen.getByRole("dialog", { name: /choose a scenario/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /cloud velocity/i }),
    ).not.toBeInTheDocument();
  });

  it("drops the workspace clone button in favour of the scenario card action", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);

    expect(
      screen.queryByRole("button", { name: /clone selected scenario/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: /starting scenario/i }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /clone scenario silicon horizon/i }),
    );
    expect(screen.getAllByLabelText(/stage \d+ title/i)).toHaveLength(5);
  });

  it("reopens the picker to change the scenario being authored", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    expect(
      screen.getByRole("heading", { name: /silicon horizon/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /select scenario/i }));
    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });
    await user.click(
      within(scenarioList(picker)).getByRole("option", {
        name: /cloud velocity/i,
      }),
    );

    expect(screen.getAllByText(/^6 questions$/i)).toHaveLength(6);
  });

  it("pairs Select Scenario with New Scenario in the workspace", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);

    const selectScenario = screen.getByRole("button", {
      name: /select scenario/i,
    });
    const newScenario = screen.getByRole("button", {
      name: /new scenario/i,
    });
    expect(selectScenario.parentElement).toBe(newScenario.parentElement);
    expect(
      screen.queryByRole("button", { name: /change scenario/i }),
    ).not.toBeInTheDocument();
  });

  it("does not parent a from-scratch scenario to the scenario that was open", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user, /cloud velocity/i);
    await startFromScratch(user);

    expect(screen.getAllByLabelText(/stage \d+ title/i)).toHaveLength(2);

    const title = screen.getByLabelText(/scenario name/i);
    await user.clear(title);
    await user.type(title, "Blank Velocity Drill");
    await user.click(screen.getByRole("button", { name: /save draft/i }));

    expect(
      screen.getByRole("heading", { name: /blank velocity drill/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/based on cloud velocity/i),
    ).not.toBeInTheDocument();
  });

  it("dismisses the picker with Escape once a scenario is open", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(screen.getByRole("button", { name: /select scenario/i }));
    expect(
      screen.getByRole("dialog", { name: /choose a scenario/i }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");

    expect(
      screen.queryByRole("dialog", { name: /choose a scenario/i }),
    ).not.toBeInTheDocument();
  });

  it("leaves the designer when Escape closes the first picker", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );
    await user.keyboard("{Escape}");

    expect(window.location.pathname).toBe("/");
    expect(
      screen.queryByRole("dialog", { name: /choose a scenario/i }),
    ).not.toBeInTheDocument();
  });

  it("names the parent scenario a custom scenario was cloned from", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(
      screen.getByRole("button", { name: /clone scenario silicon horizon/i }),
    );
    const title = screen.getByLabelText(/scenario name/i);
    await user.clear(title);
    await user.type(title, "Board Readiness Drill");
    await user.click(screen.getByRole("button", { name: /save draft/i }));

    await user.click(screen.getByRole("button", { name: /select scenario/i }));
    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });
    const clonedEntry = within(scenarioList(picker)).getByRole("option", {
      name: /board readiness drill/i,
    });
    expect(clonedEntry).toHaveTextContent(/based on silicon horizon/i);

    await user.click(clonedEntry);
    expect(screen.getAllByText(/based on silicon horizon/i)).toHaveLength(1);
  });

  it("filters the picker scenario list as the author types", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );
    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });
    await user.type(
      within(picker).getByRole("combobox", { name: /find a scenario/i }),
      "cloud",
    );

    const options = within(scenarioList(picker)).getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent(/cloud velocity/i);
  });

  it("opens the top match when the author presses Enter in the picker search", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );
    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });
    await user.type(
      within(picker).getByRole("combobox", { name: /find a scenario/i }),
      "trust{Enter}",
    );

    expect(
      screen.queryByRole("dialog", { name: /choose a scenario/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /trust at scale/i }),
    ).toBeInTheDocument();
  });

  it("reports when no scenario matches the picker search", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );
    const picker = screen.getByRole("dialog", { name: /choose a scenario/i });
    await user.type(
      within(picker).getByRole("combobox", { name: /find a scenario/i }),
      "zzzz",
    );

    expect(
      within(picker).queryByRole("listbox", { name: /scenarios/i }),
    ).not.toBeInTheDocument();
    expect(within(picker).getByText(/no scenarios match/i)).toBeInTheDocument();
  });

  it("does not repeat the active scenario in the designer header", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);

    expect(screen.queryByText(/^working on$/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /select scenario/i }),
    ).toBeInTheDocument();
  });

  it("drops the heading above the playable configuration cards", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);

    expect(
      screen.queryByRole("heading", { name: /playable configurations/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /clone scenario silicon horizon/i }),
    ).toBeInTheDocument();
  });

  it("shows how each decision choice moves the dimensions in question details", async () => {
    const user = userEvent.setup();
    render(<App />);

    await openDesigner(user);
    await user.click(
      screen.getAllByRole("button", { name: /view details for/i })[0],
    );

    const details = screen.getByRole("dialog", { name: /question details/i });
    const impacts = within(details).getAllByRole("list", {
      name: /dimension impact/i,
    });
    expect(impacts.length).toBeGreaterThan(1);
    expect(impacts[0]).toHaveTextContent(/[+-]\d+/);
  });
  it("splits the completed run into an executive outcome tab and an AI review tab", async () => {
    seedCompletedRun();
    render(<App />);

    const tabs = await screen.findByRole("tablist", {
      name: /executive outcome views/i,
    });
    expect(
      within(tabs).getByRole("tab", { name: /executive outcome/i }),
    ).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByRole("heading", { name: /goal attainment/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /copy prompt/i }),
    ).not.toBeInTheDocument();
  });

  it("copies a prompt carrying every option, the hidden effects, and the leader rationale", async () => {
    const user = userEvent.setup();
    const state = seedCompletedRun();
    render(<App />);

    await openAiReviewTab(user);
    expect(
      screen.queryByRole("heading", { name: /goal attainment/i }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /copy prompt/i }));

    const copied = await navigator.clipboard.readText();
    const round = resolveScenarioRound(siliconHorizonScenario, state, 0);
    expect(copied).toContain("Silicon Horizon");
    expect(copied).toContain(round.briefing);
    round.options.forEach((option) => {
      expect(copied).toContain(option.title);
      expect(copied).toContain("Immediate effects:");
    });
    expect(copied).toContain(state.decisions[0].rationale);
    expect(copied).toContain("## Strengths");
    expect(screen.getByRole("button", { name: /copied/i })).toBeInTheDocument();
  });

  it("saves a pasted review against the run and keeps it after the page is reopened", async () => {
    const user = userEvent.setup();
    seedCompletedRun();
    const { unmount } = render(<App />);

    await openAiReviewTab(user);
    await user.selectOptions(
      screen.getByLabelText(/which assistant/i),
      "Gemini",
    );
    await user.click(screen.getByLabelText(/assistant response/i));
    await user.paste(
      "## Strengths\n- **Round 3:** disciplined governance sequencing.",
    );
    await user.click(screen.getByRole("button", { name: /save review/i }));

    const saved = screen.getByRole("region", { name: /saved ai reviews/i });
    expect(within(saved).getByText(/gemini/i)).toBeInTheDocument();
    // The response is markdown, so it renders as headings and lists rather than
    // as its own source text.
    expect(
      within(saved).getByRole("heading", { name: /^strengths$/i }),
    ).toBeInTheDocument();
    const item = within(saved).getByRole("listitem");
    expect(item).toHaveTextContent(/disciplined governance sequencing/i);
    expect(within(item).getByText("Round 3:").tagName).toBe("STRONG");
    expect(within(saved).queryByText(/^## Strengths$/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/assistant response/i)).toHaveValue("");

    unmount();
    render(<App />);
    await openAiReviewTab(user);
    expect(
      within(
        screen.getByRole("region", { name: /saved ai reviews/i }),
      ).getByRole("listitem"),
    ).toHaveTextContent(/disciplined governance sequencing/i);
  });

  it("copies a saved review back out as the markdown that was pasted in", async () => {
    const user = userEvent.setup();
    seedCompletedRun();
    render(<App />);
    const response = "## Strengths\n- **Round 3:** clear risk posture.";

    await openAiReviewTab(user);
    await user.click(screen.getByLabelText(/assistant response/i));
    await user.paste(response);
    await user.click(screen.getByRole("button", { name: /save review/i }));

    const saved = screen.getByRole("region", { name: /saved ai reviews/i });
    await user.click(
      within(saved).getByRole("button", { name: /copy claude review/i }),
    );

    await expect(navigator.clipboard.readText()).resolves.toBe(response);
    expect(
      within(saved).getByRole("button", { name: /copied claude review/i }),
    ).toBeInTheDocument();
  });

  it("refuses to save an empty review and deletes a saved one after confirmation", async () => {
    const user = userEvent.setup();
    seedCompletedRun();
    render(<App />);

    await openAiReviewTab(user);
    expect(screen.getByRole("button", { name: /save review/i })).toBeDisabled();

    await user.click(screen.getByLabelText(/assistant response/i));
    await user.paste("## Strengths\nClear risk posture.");
    await user.click(screen.getByRole("button", { name: /save review/i }));

    await user.click(
      screen.getByRole("button", { name: /delete claude review/i }),
    );
    await user.click(screen.getByRole("button", { name: /confirm delete/i }));

    expect(
      screen.queryByRole("region", { name: /saved ai reviews/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/clear risk posture/i)).not.toBeInTheDocument();
  });
});

describe("completed play export and import", () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, "", "/");
    window.innerWidth = 1024;
    vi.restoreAllMocks();
    pinDraws();
  });

  // Captures what a download would have written, since jsdom implements
  // neither object URLs nor navigation.
  function captureDownloads() {
    const downloads: Array<{ filename: string; blob: Blob }> = [];
    let pending: Blob | null = null;
    vi.spyOn(URL, "createObjectURL").mockImplementation((source) => {
      pending = source as Blob;
      return "blob:atl-test";
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
      function (this: HTMLAnchorElement) {
        if (pending) downloads.push({ filename: this.download, blob: pending });
      },
    );
    return downloads;
  }

  function exportFileFor(state: SimulationState, aiReview?: string) {
    const report = generateExecutiveReport(state, siliconHorizonScenario);
    return {
      kind: "atl.completed-runs",
      formatVersion: 1,
      exportedAt: "2026-07-26T12:00:00.000Z",
      runs: [
        {
          id: state.sessionId,
          scenarioId: state.scenarioId,
          scenarioVersion: state.scenarioVersion,
          mode: state.configSnapshot.mode,
          createdAt: state.startedAt,
          updatedAt: state.completedAt,
          seed: state.seed,
          summary: {
            title: state.scenarioTitle,
            turn: state.maxRounds,
            capital: state.resources.budgetRemaining,
            outcome: report.goalAttainment.allMet ? "win" : "loss",
            score: report.overallScore,
            trajectory: report.trajectory,
          },
          snapshot: state,
          aiReviews: aiReview
            ? [
                {
                  id: "review-imported",
                  source: "Claude",
                  response: aiReview,
                  savedAt: "2026-07-26T09:00:00.000Z",
                },
              ]
            : undefined,
        },
      ],
    };
  }

  function jsonFile(name: string, body: unknown) {
    return new File([JSON.stringify(body)], name, {
      type: "application/json",
    });
  }

  async function openPreviousPlays(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("button", { name: /previous plays/i }));
    return screen.getByLabelText(/previous plays/i);
  }

  it("imports a shared play with its AI review from the Previous Plays screen", async () => {
    const user = userEvent.setup();
    const state = seedCompletedRun();
    const file = jsonFile(
      "shared.json",
      exportFileFor(state, "## Strengths\nDecisive governance sequencing."),
    );
    localStorage.clear();
    window.history.replaceState({}, "", "/");
    render(<App />);

    const history = await openPreviousPlays(user);
    expect(
      within(history).getByText(/completed runs will appear here/i),
    ).toBeInTheDocument();

    await user.upload(
      within(history).getByLabelText(/import a play file/i),
      file,
    );

    expect(
      await within(history).findByText(/silicon horizon/i),
    ).toBeInTheDocument();
    expect(await screen.findByText(/imported 1 play/i)).toBeInTheDocument();

    await user.click(
      within(history).getByRole("button", {
        name: /review previous play silicon horizon/i,
      }),
    );
    await openAiReviewTab(user);
    expect(
      screen.getByText(/decisive governance sequencing/i),
    ).toBeInTheDocument();
  }, 30_000);

  it("replays the imported questions even when the scenario is unknown locally", async () => {
    const user = userEvent.setup();
    const state = seedCompletedRun();
    const exported = exportFileFor(state);
    exported.runs[0].scenarioId = "a-scenario-this-device-never-had";
    exported.runs[0].snapshot = {
      ...state,
      scenarioId: "a-scenario-this-device-never-had",
    };
    const file = jsonFile("foreign.json", exported);
    localStorage.clear();
    window.history.replaceState({}, "", "/");
    render(<App />);

    const history = await openPreviousPlays(user);
    await user.upload(
      within(history).getByLabelText(/import a play file/i),
      file,
    );
    await user.click(
      await within(history).findByRole("button", {
        name: /review previous play silicon horizon/i,
      }),
    );

    // The alternate-choice list is built from the run's embedded scenario, so
    // seeing the original options proves the questions travelled in the file.
    const firstRound = resolveScenarioRound(siliconHorizonScenario, state, 0);
    const alternates = await screen.findByLabelText(/alternate choice/i);
    const chosen = state.decisions[0].optionId;
    firstRound.options
      .filter((option) => option.id !== chosen)
      .forEach((option) => {
        expect(
          within(alternates).getByRole("option", { name: option.title }),
        ).toBeInTheDocument();
      });

    await user.click(
      screen.getByRole("button", { name: /run controlled comparison/i }),
    );
    expect(
      screen.getByRole("region", { name: /controlled comparison result/i }),
    ).toBeInTheDocument();
  }, 30_000);

  it("explains why a file that is not an exported play is refused", async () => {
    const user = userEvent.setup();
    render(<App />);

    const history = await openPreviousPlays(user);
    await user.upload(
      within(history).getByLabelText(/import a play file/i),
      jsonFile("wrong.json", { kind: "atl.scenario-blueprint", stages: [] }),
    );

    expect(
      await screen.findByText(/not an exported play from this simulator/i),
    ).toBeInTheDocument();
    expect(
      within(history).getByText(/completed runs will appear here/i),
    ).toBeInTheDocument();
  });

  it("exports one play and every play from the Previous Plays screen", async () => {
    const user = userEvent.setup();
    const state = seedCompletedRun();
    window.history.replaceState({}, "", "/");
    const downloads = captureDownloads();
    render(<App />);

    const history = await openPreviousPlays(user);

    await user.click(
      within(history).getByRole("button", {
        name: /export previous play silicon horizon/i,
      }),
    );
    expect(downloads).toHaveLength(1);
    expect(downloads[0].filename).toMatch(/^atl-run-silicon-horizon-.*\.json$/);
    const single = JSON.parse(await downloads[0].blob.text());
    expect(single.kind).toBe("atl.completed-runs");
    expect(single.runs).toHaveLength(1);
    expect(single.runs[0].id).toBe(state.sessionId);
    expect(single.runs[0].snapshot.scenarioSnapshot.rounds.length).toBe(
      siliconHorizonScenario.rounds.length,
    );

    await user.click(
      within(history).getByRole("button", { name: /export all/i }),
    );
    expect(downloads).toHaveLength(2);
    expect(downloads[1].filename).toMatch(/^atl-run-silicon-horizon-.*\.json$/);
  }, 30_000);

  it("offers nothing to export when there are no completed plays", async () => {
    const user = userEvent.setup();
    render(<App />);

    const history = await openPreviousPlays(user);

    expect(
      within(history).queryByRole("button", { name: /export all/i }),
    ).not.toBeInTheDocument();
    // Import stays reachable so a shared play can land on an empty device.
    expect(
      within(history).getByLabelText(/import a play file/i),
    ).toBeInTheDocument();
  });

  it("asks before an imported file overwrites a play already on this device", async () => {
    const user = userEvent.setup();
    const state = seedCompletedRun();
    window.history.replaceState({}, "", "/");
    render(<App />);

    const history = await openPreviousPlays(user);
    await user.upload(
      within(history).getByLabelText(/import a play file/i),
      jsonFile("shared.json", exportFileFor(state, "## Strengths\nOverwritten.")),
    );

    // Nothing is written until the overwrite is accepted.
    const confirm = await screen.findByRole("dialog", {
      name: /replace plays already saved here/i,
    });
    expect(
      within(confirm).getByText(/would replace 1 play already on this device/i),
    ).toBeInTheDocument();
    expect(within(confirm).getByText(/silicon horizon/i)).toBeInTheDocument();
    expect(
      JSON.parse(localStorage.getItem("atl.completedRuns.v1") ?? "{}").value[0]
        .aiReviews,
    ).toBeUndefined();

    await user.click(screen.getByRole("button", { name: /replace/i }));

    expect(await screen.findByText(/updated 1 existing play/i)).toBeInTheDocument();
    expect(
      JSON.parse(localStorage.getItem("atl.completedRuns.v1") ?? "{}").value[0]
        .aiReviews,
    ).toHaveLength(1);
  }, 30_000);

  it("writes nothing when an overwrite is cancelled", async () => {
    const user = userEvent.setup();
    const state = seedCompletedRun();
    window.history.replaceState({}, "", "/");
    render(<App />);

    const history = await openPreviousPlays(user);
    await user.upload(
      within(history).getByLabelText(/import a play file/i),
      jsonFile("shared.json", exportFileFor(state, "## Strengths\nOverwritten.")),
    );
    await user.click(
      await screen.findByRole("button", { name: /cancel import/i }),
    );

    expect(
      screen.queryByText(/would replace 1 play already on this device/i),
    ).not.toBeInTheDocument();
    expect(
      JSON.parse(localStorage.getItem("atl.completedRuns.v1") ?? "{}").value[0]
        .aiReviews,
    ).toBeUndefined();
  }, 30_000);

  it("imports a play that overwrites nothing without asking", async () => {
    const user = userEvent.setup();
    const state = seedCompletedRun();
    const exported = exportFileFor(state);
    exported.runs[0].id = "a-run-this-device-never-had";
    localStorage.clear();
    window.history.replaceState({}, "", "/");
    render(<App />);

    const history = await openPreviousPlays(user);
    await user.upload(
      within(history).getByLabelText(/import a play file/i),
      jsonFile("new.json", exported),
    );

    expect(await screen.findByText(/imported 1 play/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/would replace/i),
    ).not.toBeInTheDocument();
  }, 30_000);

  it("marks a review that arrived inside an imported play", async () => {
    const user = userEvent.setup();
    const state = seedCompletedRun();
    const file = jsonFile(
      "shared.json",
      exportFileFor(state, "## Strengths\nDecisive governance sequencing."),
    );
    localStorage.clear();
    window.history.replaceState({}, "", "/");
    render(<App />);

    const history = await openPreviousPlays(user);
    await user.upload(
      within(history).getByLabelText(/import a play file/i),
      file,
    );
    await user.click(
      await within(history).findByRole("button", {
        name: /review previous play silicon horizon/i,
      }),
    );
    await openAiReviewTab(user);

    const saved = screen.getByRole("region", { name: /saved ai reviews/i });
    expect(within(saved).getByText(/from an imported play/i)).toBeInTheDocument();
  }, 30_000);

  it("does not mark a review saved on this device", async () => {
    const user = userEvent.setup();
    seedCompletedRun();
    window.history.replaceState({}, "", "/");
    render(<App />);

    const history = await openPreviousPlays(user);
    await user.click(
      within(history).getByRole("button", {
        name: /review previous play silicon horizon/i,
      }),
    );
    await openAiReviewTab(user);
    await user.type(
      screen.getByLabelText(/assistant response/i),
      "## Strengths\nLocally obtained.",
    );
    await user.click(screen.getByRole("button", { name: /save review/i }));

    const saved = await screen.findByRole("region", {
      name: /saved ai reviews/i,
    });
    expect(
      within(saved).queryByText(/from an imported play/i),
    ).not.toBeInTheDocument();
  }, 30_000);

  it("keeps the Scenario Designer free of play export", async () => {
    const user = userEvent.setup();
    seedCompletedRun();
    window.history.replaceState({}, "", "/");
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: /open scenario designer/i }),
    );

    expect(
      screen.queryByRole("region", { name: /completed play archive/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /export plays/i }),
    ).not.toBeInTheDocument();
  }, 30_000);

  it("says scores are for practice and not an assessment of a leader", async () => {
    const user = userEvent.setup();
    render(<App />);

    await completeSetup(user);
    await user.click(screen.getByRole("button", { name: /launch simulation/i }));

    expect(
      screen.getByText(/not a validated assessment of a leader/i),
    ).toBeInTheDocument();
  });

  it("tells the player when an earlier choice lands, and which one", async () => {
    const user = userEvent.setup();
    // The question mix follows the seed, so pin it.
    vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue(
      "00000000-0000-4000-8000-000000000001",
    );
    render(<App />);
    await startSession(user);
    expect(
      screen.queryByRole("region", { name: /arriving from earlier/i }),
    ).not.toBeInTheDocument();

    // Delayed effects take one or two rounds to land.
    for (let stage = 2; stage <= 3; stage += 1) {
      await submitRound(user);
      await user.click(
        screen.getByRole("button", { name: new RegExp(`continue to stage ${stage}`, "i") }),
      );
    }

    const arrivals = screen.getByRole("region", {
      name: /arriving from earlier/i,
    });
    expect(within(arrivals).getAllByText(/because you chose/i).length).toBeGreaterThan(0);
    expect(arrivals.textContent).not.toContain("..");
  });

  it.each([
    ["learning", true],
    ["assessment", false],
  ] as const)("in %s mode shows a real case only after the choice", async (mode, shown) => {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByRole("combobox", { name: /scenario/i }), "shadow-ai-crisis");
    await startSession(user, mode);
    expect(screen.queryByRole("region", { name: /from the real world/i })).not.toBeInTheDocument();
    await submitRound(user);
    const note = screen.queryByRole("region", { name: /from the real world/i });
    if (shown) expect(note).toHaveTextContent(/samsung/i);
    else expect(note).not.toBeInTheDocument();
  });

  it("closes with the reaction to the last decision and one list of executives", async () => {
    const user = userEvent.setup();
    render(<App />);
    await startSession(user, "learning");
    expect(screen.getByRole("region", { name: "Executive team" })).toBeInTheDocument();
    while (!screen.queryByText(/who would back your next request/i)) {
      await submitRound(user);
      const next = screen.queryByRole("button", { name: /continue to stage/i });
      if (next) await user.click(next);
    }
    expect(screen.getByRole("region", { name: /how the executives reacted/i })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Executive team" })).not.toBeInTheDocument();
  });

  it("keeps an unaffordable option on screen, closed and with the reason", async () => {
    const user = userEvent.setup();
    // Not every draw is expensive enough to run short, so pin one that is.
    vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue(
      "00000000-0000-4000-8000-000000000001",
    );
    render(<App />);
    await user.selectOptions(screen.getByRole("combobox", { name: /scenario/i }), "shadow-ai-crisis");
    await startSession(user, "learning");
    const closed = () => screen.queryAllByRole("radio").filter((radio) => radio.hasAttribute("disabled"));
    expect(closed()).toHaveLength(0);
    let seen = 0;
    while (screen.queryByRole("button", { name: /submit decision/i })) {
      // A question with a date has a fourth choice: asking to move it.
      const choices = screen.queryByText("The date") ? 4 : 3;
      expect(screen.getAllByRole("radio")).toHaveLength(choices);
      seen += closed().length;
      if (closed().length) expect(screen.getAllByText(/over budget: you have \$/i)).toHaveLength(closed().length);
      const open = screen.getAllByRole<HTMLInputElement>("radio").filter((radio) => !radio.disabled);
      const price = (radio: HTMLElement) => {
        const [, amount, unit] = radio.closest("label")!.textContent!.match(/\$([\d.,]+)([MK]?)/)!;
        return Number(amount.replace(/,/g, "")) * (unit === "M" ? 1000 : 1);
      };
      await user.click(open.sort((a, b) => price(b) - price(a))[0]);
      await user.type(screen.getByLabelText(/decision rationale/i), "Spend it while we have it.");
      await user.click(screen.getByRole("button", { name: /submit decision/i }));
      const next = screen.queryByRole("button", { name: /continue to stage/i });
      if (next) await user.click(next);
    }
    expect(seen).toBeGreaterThan(0);
    // Somewhere in the comparison is a path this budget never allowed.
    const options = within(screen.getByLabelText(/alternate choice/i)).getAllByRole("option");
    expect(options.length).toBeGreaterThan(0);
    let blocked = 0;
    for (const stage of within(screen.getByLabelText(/decision to reconsider/i)).getAllByRole("option")) {
      await user.selectOptions(screen.getByLabelText(/decision to reconsider/i), stage);
      for (const option of within(screen.getByLabelText(/alternate choice/i)).getAllByRole("option")) {
        await user.selectOptions(screen.getByLabelText(/alternate choice/i), option);
        if (screen.queryByText(/would have left too little for stage|was over budget at stage/i)) {
          blocked += 1;
          expect(screen.getByRole("button", { name: /run controlled comparison/i })).toBeDisabled();
        }
      }
    }
    expect(blocked).toBeGreaterThan(0);
  });

  it.each(["learning", "assessment"] as const)(
    "shows what the person who set the date said, after asking, in %s mode",
    async (mode) => {
      const user = userEvent.setup();
      // This draw has dated questions before the last stage and on it.
      vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue(
        "00000000-0000-4000-8000-000000000001",
      );
      render(<App />);
      await user.selectOptions(screen.getByRole("combobox", { name: /scenario/i }), "saas-ai-scale");
      await startSession(user, mode);
      let answers = 0;
      while (screen.queryByRole("button", { name: /submit decision/i })) {
        expect(screen.queryByRole("heading", { name: "The answer" })).toBeNull();
        const ask = screen.queryByRole("radio", { name: /ask to move the date/i });
        await user.click(ask ?? screen.getAllByRole("radio")[0]);
        await user.type(screen.getByLabelText(/decision rationale/i), "Find out who chose the date.");
        await user.click(screen.getByRole("button", { name: /submit decision/i }));
        const heading = screen.queryByRole("heading", { name: "The answer" });
        expect(Boolean(heading)).toBe(Boolean(ask));
        if (ask) answers += 1;
        const next = screen.queryByRole("button", { name: /continue to stage/i });
        if (next) await user.click(next);
      }
      expect(answers).toBeGreaterThan(0);
    },
  );

  it("opens every screen of a run at the top", async () => {
    const user = userEvent.setup();
    const scrolled = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<App />);
    expect(scrolled).not.toHaveBeenCalled();

    const opensAtTop = async (name: RegExp) => {
      scrolled.mockClear();
      await user.click(screen.getByRole("button", { name }));
      expect(scrolled).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    };
    await completeSetup(user);
    await opensAtTop(/launch simulation/i);
    await opensAtTop(/enter command center/i);
    await user.click(screen.getAllByRole("radio")[0]);
    await user.type(screen.getByLabelText(/decision rationale/i), "Read the situation first.");
    expect(scrolled).toHaveBeenCalledTimes(1);
    await opensAtTop(/submit decision/i);
    await opensAtTop(/continue to stage 2/i);
  });

  it("saves by itself after each decision, so a closed tab loses nothing", async () => {
    const user = userEvent.setup();
    const saved = () => JSON.parse(localStorage.getItem("atl.savedSessions.v1") ?? '{"value":[]}').value;
    const page = render(<App />);
    await chooseSiliconHorizon(user);
    await startSession(user);
    expect(saved()).toHaveLength(0);

    await submitRound(user);
    await waitFor(() => expect(saved()).toHaveLength(1));
    expect(saved()[0].snapshot.phase).toBe("consequence");
    await user.click(screen.getByRole("button", { name: /continue to stage 2/i }));
    await waitFor(() => expect(saved()[0].snapshot.phase).toBe("active"));
    const question = screen.getByRole("heading", { level: 1 }).textContent;

    page.unmount();
    window.history.replaceState({}, "", "/continue");
    render(<App />);
    await user.click(await screen.findByRole("button", { name: /continue silicon horizon/i }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(question!);
    expect(saved()).toHaveLength(1);
  });

  it("leaves a saved run without a warning, but not a half-written decision", async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<App />);
    await startSession(user);
    await submitRound(user);
    await user.click(screen.getByRole("button", { name: /continue to stage 2/i }));
    await user.type(screen.getByLabelText(/decision rationale/i), "Half a thought");
    await user.click(screen.getByRole("button", { name: /back to start new/i }));
    expect(confirm).toHaveBeenCalledTimes(1);
    await user.clear(screen.getByLabelText(/decision rationale/i));
    await user.click(screen.getByRole("button", { name: /back to start new/i }));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("region", { name: /choose your scenario/i })).toBeInTheDocument();
  });

  it("drops the automatic save once the run is finished", async () => {
    const user = userEvent.setup();
    render(<App />);
    await startSession(user);
    while (screen.queryByRole("button", { name: /submit decision/i })) {
      await submitRound(user);
      const next = screen.queryByRole("button", { name: /continue to stage/i });
      if (next) await user.click(next);
    }
    await screen.findByRole("heading", { name: /executive outcome/i });
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem("atl.savedSessions.v1")!).value).toHaveLength(0),
    );
  });

  it("keeps the scenario picked by arrow key in view", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /open scenario designer/i }));
    const options = screen.getAllByRole("option");
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(options[2]).toHaveAttribute("aria-selected", "true");
    expect(scrollIntoView.mock.instances.at(-1)).toBe(options[2]);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: "nearest" });
  });

  it("opens on Agents in Production", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole("combobox", { name: /scenario/i })).toHaveValue("agentic-ai-governance");
    expect(screen.getByRole("heading", { name: "Agents in Production" })).toBeInTheDocument();
    await startSession(user);
    expect(screen.getAllByText("$11.5M").length).toBeGreaterThan(0);
  });
});
