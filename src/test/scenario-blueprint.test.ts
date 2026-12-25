import { describe, expect, it } from "vitest";
import { siliconHorizonScenario } from "../scenario";
import { DEFAULT_SCORING_WEIGHTS } from "../engine";
import {
  MAX_SCENARIO_STAGES,
  materializeScenarioDesign,
} from "../scenario-designer";
import {
  DEFAULT_BLUEPRINT_STAGES,
  MIN_BLUEPRINT_STAGES,
  SCENARIO_BLUEPRINT_EXAMPLE,
  blueprintToScenarioRecords,
  buildScenarioBlueprintPrompt,
  importScenarioBlueprint,
  parseScenarioBlueprint,
  type ScenarioBlueprint,
} from "../scenario-blueprint";

const NOW = "2026-07-25T20:00:00.000Z";
const IMPORT_OPTIONS = {
  id: "scenario-import-test",
  baseScenario: siliconHorizonScenario,
  timestamp: NOW,
};

function validBlueprint(): ScenarioBlueprint {
  const option = (title: string) => ({
    title,
    summary: `${title} summary that is descriptive enough.`,
    tradeoff: `${title} tradeoff.`,
    budgetCost: 5_000_000,
    effects: [
      { metric: "valueOutlook" as const, delta: 8 },
      { metric: "riskExposure" as const, delta: 3 },
    ],
    tags: ["balanced"],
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
        type: "brief" as const,
        title: "Board mandate",
        summary: "Show measurable value inside 12 months.",
        detail: "The board supports the envelope but expects quarterly evidence.",
      },
    ],
    options: [option("Focused bet"), option("Broad portfolio")],
  });
  return {
    title: "Aurora AI Transformation",
    summary: "A regional bank scales AI across service and risk operations.",
    industry: "Financial Services",
    mandate: "Deliver value within 12 months without eroding trust.",
    constraints: ["Legacy core systems", "Regulatory scrutiny"],
    startingCapital: 40_000_000,
    stages: [
      { title: "Set the ambition", questions: [question("the ambition")] },
      { title: "Scale the wins", questions: [question("scaling")] },
    ],
  };
}

describe("import quality report", () => {
  it("imports a thin scenario but says where it falls short of the built-ins", () => {
    const result = importScenarioBlueprint(
      JSON.stringify(validBlueprint()),
      IMPORT_OPTIONS,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.warnings.join(" ")).toMatch(/second-order/i);
    expect(result.warnings.join(" ")).toMatch(/workforceTrust/);
  });

  it("reports nothing against the worked example the prompt ships", () => {
    const result = importScenarioBlueprint(
      JSON.stringify(SCENARIO_BLUEPRINT_EXAMPLE),
      IMPORT_OPTIONS,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.warnings).toEqual([]);
  });
});

describe("parseScenarioBlueprint", () => {
  it("rejects invalid JSON without throwing", () => {
    const result = parseScenarioBlueprint("{ not json");
    expect(result.blueprint).toBeUndefined();
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("rejects a payload whose stages are not an array", () => {
    const result = parseScenarioBlueprint(
      JSON.stringify({ title: "X", summary: "Y", stages: "nope" }),
    );
    expect(result.blueprint).toBeUndefined();
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("rejects an effect whose metric is not a real metric", () => {
    const blueprint = validBlueprint();
    // @ts-expect-error deliberately invalid metric for the test
    blueprint.stages[0].questions[0].options[0].effects[0].metric = "madeUp";
    const result = parseScenarioBlueprint(JSON.stringify(blueprint));
    expect(result.blueprint).toBeUndefined();
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("accepts a well-formed blueprint", () => {
    const result = parseScenarioBlueprint(JSON.stringify(validBlueprint()));
    expect(result.errors).toEqual([]);
    expect(result.blueprint?.title).toBe("Aurora AI Transformation");
  });
});

describe("blueprintToScenarioRecords", () => {
  it("produces published custom v1 questions with unique wired ids", () => {
    const { questions, design } = blueprintToScenarioRecords(
      validBlueprint(),
      IMPORT_OPTIONS,
    );

    expect(questions).toHaveLength(2);
    expect(questions.every((q) => q.status === "published")).toBe(true);
    expect(questions.every((q) => q.origin === "custom")).toBe(true);
    expect(questions.every((q) => q.version === 1)).toBe(true);
    const ids = questions.map((q) => q.questionId);
    expect(new Set(ids).size).toBe(ids.length);

    expect(design.status).toBe("draft");
    expect(design.baseScenarioId).toBe(siliconHorizonScenario.id);
    expect(design.stages).toHaveLength(2);
    expect(design.questionRefs).toHaveLength(2);
    design.stages.forEach((stage) => {
      expect(
        design.questionRefs.some((ref) => ref.stageId === stage.id),
      ).toBe(true);
    });
  });

  // Stage ids are the only key the question library matches on, so an import
  // that reused generic ids would surface its questions inside other scenarios.
  it("scopes stage ids to the design so two imports never collide", () => {
    const first = blueprintToScenarioRecords(validBlueprint(), IMPORT_OPTIONS);
    const second = blueprintToScenarioRecords(validBlueprint(), {
      ...IMPORT_OPTIONS,
      id: "scenario-import-other",
    });

    const firstIds = first.design.stages.map((stage) => stage.id);
    const secondIds = second.design.stages.map((stage) => stage.id);

    expect(firstIds.some((id) => secondIds.includes(id))).toBe(false);
    expect(
      first.questions.some((question) =>
        secondIds.includes(question.stageId),
      ),
    ).toBe(false);
  });

  it("avoids question ids that the library already uses", () => {
    const taken = blueprintToScenarioRecords(
      validBlueprint(),
      IMPORT_OPTIONS,
    ).questions.map((question) => question.questionId);

    const { questions } = blueprintToScenarioRecords(validBlueprint(), {
      ...IMPORT_OPTIONS,
      existingQuestionIds: taken,
    });

    const ids = questions.map((question) => question.questionId);
    expect(ids.some((id) => taken.includes(id))).toBe(false);
    expect(new Set(ids).size).toBe(ids.length);
    questions.forEach((question) => {
      expect(question.round.id).toBe(`${question.questionId}-v1`);
    });
  });

  it("carries the blueprint's mandate, constraints, and startingCapital onto the design", () => {
    const { design } = blueprintToScenarioRecords(
      validBlueprint(),
      IMPORT_OPTIONS,
    );

    expect(design.mandate).toBe("Deliver value within 12 months without eroding trust.");
    expect(design.constraints).toEqual([
      "Legacy core systems",
      "Regulatory scrutiny",
    ]);
    expect(design.startingCapital).toBe(40_000_000);
  });

  it("round-trips into a playable scenario via materializeScenarioDesign", () => {
    const { questions, design } = blueprintToScenarioRecords(
      validBlueprint(),
      IMPORT_OPTIONS,
    );
    const scenario = materializeScenarioDesign(
      design,
      siliconHorizonScenario,
      questions,
    );
    expect(scenario.stages).toHaveLength(2);
    expect(scenario.rounds).toHaveLength(2);
    expect(scenario.title).toBe("Aurora AI Transformation");
  });

  // A scenario that cannot state where the organization already stands plays
  // from whichever built-in it happened to be based on, however differently it
  // is narrated — the defect ADR-0030 removed from the generated packs.
  it("carries the blueprint's own starting posture through to the played scenario", () => {
    const blueprint = validBlueprint();
    blueprint.startingMetrics = {
      valueOutlook: 40,
      deliveryMomentum: 30,
      workforceTrust: 48,
      riskExposure: 32,
      governanceMaturity: 52,
      technicalResilience: 46,
      leadershipAlignment: 50,
      transformationDebt: 42,
    };
    const { questions, design } = blueprintToScenarioRecords(
      blueprint,
      IMPORT_OPTIONS,
    );
    const scenario = materializeScenarioDesign(
      design,
      siliconHorizonScenario,
      questions,
    );

    expect(design.startingMetrics).toEqual(blueprint.startingMetrics);
    expect(scenario.startingMetrics).toEqual(blueprint.startingMetrics);
    expect(scenario.startingMetrics).not.toEqual(
      siliconHorizonScenario.startingMetrics,
    );
  });

  it("falls back to the base scenario's posture when the blueprint omits one", () => {
    const { questions, design } = blueprintToScenarioRecords(
      validBlueprint(),
      IMPORT_OPTIONS,
    );
    const scenario = materializeScenarioDesign(
      design,
      siliconHorizonScenario,
      questions,
    );

    expect(scenario.startingMetrics).toEqual(
      siliconHorizonScenario.startingMetrics,
    );
  });

  it("materializes the blueprint's mandate, constraints, and startingCapital instead of the base scenario's", () => {
    const { questions, design } = blueprintToScenarioRecords(
      validBlueprint(),
      IMPORT_OPTIONS,
    );
    const scenario = materializeScenarioDesign(
      design,
      siliconHorizonScenario,
      questions,
    );

    expect(scenario.mandate).toBe("Deliver value within 12 months without eroding trust.");
    expect(scenario.constraints).toEqual([
      "Legacy core systems",
      "Regulatory scrutiny",
    ]);
    expect(scenario.startingCapital).toBe(40_000_000);
    // guard against silently inheriting the base scenario
    expect(scenario.mandate).not.toBe(siliconHorizonScenario.mandate);
    expect(scenario.startingCapital).not.toBe(
      siliconHorizonScenario.startingCapital,
    );
  });
});

describe("importScenarioBlueprint", () => {
  it("returns records for a valid blueprint", () => {
    const result = importScenarioBlueprint(
      JSON.stringify(validBlueprint()),
      IMPORT_OPTIONS,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.questions).toHaveLength(2);
      expect(result.design.status).toBe("draft");
    }
  });

  it("blocks import when an option is missing coaching", () => {
    const blueprint = validBlueprint();
    blueprint.stages[0].questions[0].options[0].coaching = "";
    const result = importScenarioBlueprint(
      JSON.stringify(blueprint),
      IMPORT_OPTIONS,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(" ")).toMatch(/coaching/i);
    }
  });

  it("blocks import when scoring weights do not total 100", () => {
    const blueprint = validBlueprint();
    blueprint.scoringWeights = {
      valueOutlook: 50,
      deliveryMomentum: 10,
      workforceTrust: 10,
      riskExposure: 10,
      governanceMaturity: 10,
      technicalResilience: 10,
      leadershipAlignment: 10,
      transformationDebt: 10,
    };
    const result = importScenarioBlueprint(
      JSON.stringify(blueprint),
      IMPORT_OPTIONS,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(" ")).toMatch(/100/);
    }
  });

  it("blocks import when the starting posture is missing a metric", () => {
    const blueprint = validBlueprint();
    blueprint.startingMetrics = {
      valueOutlook: 40,
      deliveryMomentum: 30,
      workforceTrust: 48,
      riskExposure: 32,
      governanceMaturity: 52,
      technicalResilience: 46,
      leadershipAlignment: 50,
    } as ScenarioBlueprint["startingMetrics"];
    const result = importScenarioBlueprint(
      JSON.stringify(blueprint),
      IMPORT_OPTIONS,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(" ")).toMatch(/transformationDebt/);
    }
  });

  // Metrics are clamped to 0-100 everywhere else in the engine, so a posture
  // outside that range would silently become a different scenario on turn one.
  it("blocks import when the starting posture sits outside 0-100", () => {
    const blueprint = validBlueprint();
    blueprint.startingMetrics = {
      valueOutlook: 140,
      deliveryMomentum: 30,
      workforceTrust: 48,
      riskExposure: 32,
      governanceMaturity: 52,
      technicalResilience: 46,
      leadershipAlignment: 50,
      transformationDebt: 42,
    };
    const result = importScenarioBlueprint(
      JSON.stringify(blueprint),
      IMPORT_OPTIONS,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join(" ")).toMatch(/0 and 100/);
    }
  });

  it("blocks import with fewer than two stages", () => {
    const blueprint = validBlueprint();
    blueprint.stages = [blueprint.stages[0]];
    const result = importScenarioBlueprint(
      JSON.stringify(blueprint),
      IMPORT_OPTIONS,
    );
    expect(result.ok).toBe(false);
  });

  it("imports a blueprint that uses the full stage allowance", () => {
    const blueprint = validBlueprint();
    const template = blueprint.stages[0];
    blueprint.stages = Array.from({ length: MAX_SCENARIO_STAGES }, (_, index) => ({
      ...structuredClone(template),
      title: `Stage ${index + 1}`,
    }));
    const result = importScenarioBlueprint(
      JSON.stringify(blueprint),
      IMPORT_OPTIONS,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.design.stages).toHaveLength(MAX_SCENARIO_STAGES);
    }
  });

  it("blocks import when a stage has no questions", () => {
    const blueprint = validBlueprint();
    blueprint.stages[1].questions = [];
    const result = importScenarioBlueprint(
      JSON.stringify(blueprint),
      IMPORT_OPTIONS,
    );
    expect(result.ok).toBe(false);
  });

  it("blocks import when a question has fewer than two options", () => {
    const blueprint = validBlueprint();
    blueprint.stages[0].questions[0].options = [
      blueprint.stages[0].questions[0].options[0],
    ];
    const result = importScenarioBlueprint(
      JSON.stringify(blueprint),
      IMPORT_OPTIONS,
    );
    expect(result.ok).toBe(false);
  });
});

describe("buildScenarioBlueprintPrompt", () => {
  it("describes the schema, the metrics, and the user's request", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A hospital network rolling out clinical AI copilots.",
    });
    expect(prompt).toContain("stages");
    expect(prompt).toContain("valueOutlook");
    expect(prompt).toContain("riskExposure");
    expect(prompt).toContain("hospital network rolling out clinical AI copilots");
    expect(prompt.toLowerCase()).toContain("json");
  });

  it("asks for the requested number of questions per stage", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A bank scaling AI in fraud detection.",
      questionsPerStage: 6,
    });
    expect(prompt).toContain("6 questions");
  });

  it("defaults to four questions per stage when none is given", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A bank scaling AI in fraud detection.",
    });
    expect(prompt).toContain("4 questions");
  });

  it("passes the optional framing through when it is supplied", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A hospital network adopting clinical AI.",
      title: "Ward Zero",
      mandate: "Cut diagnostic turnaround by 30% in a year.",
      constraints: ["Fragmented EHR data", "Clinician skepticism"],
      startingCapital: 30_000_000,
    });

    expect(prompt).toContain("Ward Zero");
    expect(prompt).toContain("Cut diagnostic turnaround by 30% in a year.");
    expect(prompt).toContain("Fragmented EHR data");
    expect(prompt).toContain("Clinician skepticism");
    expect(prompt).toContain("30000000");
  });

  it("omits framing lines the author left blank", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A utility modernizing grid operations.",
      title: "   ",
      constraints: ["", "  "],
    });

    expect(prompt).not.toContain("Use this scenario name");
    expect(prompt).not.toContain("Executive mandate to honor");
    expect(prompt).not.toContain("Known constraints to respect");
  });

  it("asks for five stages when no count is given", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A bank scaling AI in fraud detection.",
    });
    expect(DEFAULT_BLUEPRINT_STAGES).toBe(5);
    expect(prompt).toContain("Produce exactly 5 stages.");
  });

  it("asks for the requested number of stages when it is in range", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A bank scaling AI in fraud detection.",
      stageCount: 9,
    });
    expect(prompt).toContain("Produce exactly 9 stages.");
  });

  it("raises a requested stage count below the four-stage minimum", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A bank scaling AI in fraud detection.",
      stageCount: 2,
    });
    expect(MIN_BLUEPRINT_STAGES).toBe(4);
    expect(prompt).toContain("Produce exactly 4 stages.");
  });

  it("caps a requested stage count at the fifteen-stage maximum", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A bank scaling AI in fraud detection.",
      stageCount: 40,
    });
    expect(MAX_SCENARIO_STAGES).toBe(15);
    expect(prompt).toContain("Produce exactly 15 stages.");
  });

  it("asks for a starting posture and a scorecard rather than offering defaults", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A bank scaling AI in fraud detection.",
    });

    expect(prompt).toContain("startingMetrics");
    expect(prompt).toMatch(/where the organization already stands/i);
    expect(prompt).toMatch(/scorecard|what this board counts/i);
    expect(prompt).not.toMatch(/omit them to accept sensible defaults/i);
  });

  // The example is what the model actually imitates, so it has to demonstrate
  // the two rules above rather than only stating them.
  it("embeds an example that states its own posture and scorecard", () => {
    expect(SCENARIO_BLUEPRINT_EXAMPLE.startingMetrics).toBeDefined();
    expect(SCENARIO_BLUEPRINT_EXAMPLE.scoringWeights).not.toEqual(
      DEFAULT_SCORING_WEIGHTS,
    );
  });

  it("embeds an example that imports cleanly (drift guard)", () => {
    const result = importScenarioBlueprint(
      JSON.stringify(SCENARIO_BLUEPRINT_EXAMPLE),
      IMPORT_OPTIONS,
    );
    expect(result.ok).toBe(true);
    const prompt = buildScenarioBlueprintPrompt({ description: "anything" });
    expect(prompt).toContain(SCENARIO_BLUEPRINT_EXAMPLE.title);
  });
});
