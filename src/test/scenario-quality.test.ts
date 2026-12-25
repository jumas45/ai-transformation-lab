import { describe, expect, it } from "vitest";
import { assessScenarioQuality } from "../scenario-quality";
import { builtInScenarios } from "../scenario-packs";
import {
  SCENARIO_BLUEPRINT_EXAMPLE,
  blueprintToScenarioRecords,
  buildScenarioBlueprintPrompt,
} from "../scenario-blueprint";
import { materializeScenarioDesign } from "../scenario-designer";
import { blankBaseScenario } from "../scenario";
import type { DecisionOption, PlayableScenario } from "../scenario";

function scenarioWith(options: DecisionOption[]): PlayableScenario {
  return {
    id: "quality-probe",
    version: "1.0.0",
    title: "Quality probe",
    industry: "Test",
    summary: "",
    mandate: "",
    constraints: [],
    stages: [{ id: "only", title: "Only stage" }],
    maxTurns: 1,
    apPerTurn: 1,
    startingCapital: 1_000_000,
    startingMetrics: {
      valueOutlook: 50,
      deliveryMomentum: 50,
      workforceTrust: 50,
      riskExposure: 50,
      governanceMaturity: 50,
      technicalResilience: 50,
      leadershipAlignment: 50,
      transformationDebt: 50,
    },
    rounds: [
      {
        id: "only",
        sequence: 1,
        title: "Only decision",
        decision: "Choose.",
        tension: "None",
        stakeholder: "CEO",
        briefing: "Probe.",
        evidence: [],
        options,
      },
    ],
    roundVariants: {},
  };
}

function option(
  id: string,
  effects: DecisionOption["effects"],
  delayedEffects: DecisionOption["delayedEffects"] = [
    {
      afterRounds: 1,
      label: "Later.",
      effects: [{ metric: "valueOutlook", delta: 2 }],
    },
  ],
): DecisionOption {
  return {
    id,
    title: id,
    summary: "",
    tradeoff: "",
    budgetCost: 0,
    effects,
    delayedEffects,
    tags: [],
    framework: "",
    coaching: "",
    action: "",
  };
}

/** Every metric moved by something, so only the checks under test can fire. */
const COMPLETE_COVERAGE: DecisionOption["effects"] = [
  { metric: "valueOutlook", delta: 4 },
  { metric: "deliveryMomentum", delta: 4 },
  { metric: "workforceTrust", delta: 4 },
  { metric: "riskExposure", delta: -4 },
  { metric: "governanceMaturity", delta: 4 },
  { metric: "technicalResilience", delta: 4 },
  { metric: "leadershipAlignment", delta: 4 },
  { metric: "transformationDebt", delta: -4 },
];

describe("scenario quality assessment", () => {
  it("passes every built-in scenario, generated and hand-authored", () => {
    builtInScenarios.forEach((scenario) => {
      expect([scenario.id, assessScenarioQuality(scenario)]).toEqual([
        scenario.id,
        [],
      ]);
    });
  });

  it("flags options that carry no second-order consequence", () => {
    const warnings = assessScenarioQuality(
      scenarioWith([
        option("with-delay", COMPLETE_COVERAGE),
        option("without-delay", [{ metric: "deliveryMomentum", delta: 9 }], []),
      ]),
    );

    expect(warnings.join(" ")).toMatch(/second-order|delayed/i);
  });

  it("flags an option no situation can make the right call", () => {
    const warnings = assessScenarioQuality(
      scenarioWith([
        option("strong", COMPLETE_COVERAGE),
        option("dominated", [
          { metric: "valueOutlook", delta: 1 },
          { metric: "riskExposure", delta: 6 },
        ]),
      ]),
    );

    expect(warnings.join(" ")).toMatch(/dominated/i);
  });

  it("flags a scenario that asks the same question at every stage", () => {
    const base = scenarioWith([
      option("commit", COMPLETE_COVERAGE),
      option("build", [
        { metric: "governanceMaturity", delta: 8 },
        { metric: "deliveryMomentum", delta: -3 },
      ]),
    ]);
    const repeated: PlayableScenario = {
      ...base,
      stages: [0, 1, 2].map((index) => ({
        id: `stage-${index}`,
        title: `Stage ${index}`,
      })),
      rounds: [0, 1, 2].map((index) => ({
        ...base.rounds[0],
        id: `round-${index}`,
        sequence: index + 1,
      })),
    };

    expect(assessScenarioQuality(repeated).join(" ")).toMatch(
      /same thing with different words/i,
    );
  });

  // The blank canvas starts every metric at 50 as a placeholder. A scenario
  // that keeps it has no organizational shape for the engine's absorption and
  // compounding rules to read, so the same decision plays the same way in it
  // as in any other flat scenario however differently it is narrated.
  it("flags a scenario that starts every metric from the same placeholder", () => {
    const warnings = assessScenarioQuality(
      scenarioWith([
        option("one", COMPLETE_COVERAGE),
        option("two", [
          { metric: "deliveryMomentum", delta: 7 },
          { metric: "riskExposure", delta: 5 },
        ]),
      ]),
    );

    expect(warnings.join(" ")).toMatch(/every metric.*50|starts.*50/i);
  });

  it("accepts a scenario that states where the organization already stands", () => {
    const shaped = scenarioWith([
      option("one", COMPLETE_COVERAGE),
      option("two", [
        { metric: "deliveryMomentum", delta: 7 },
        { metric: "riskExposure", delta: 5 },
      ]),
    ]);
    shaped.startingMetrics = {
      ...shaped.startingMetrics,
      governanceMaturity: 30,
      deliveryMomentum: 62,
    };

    expect(assessScenarioQuality(shaped).join(" ")).not.toMatch(/every metric/i);
  });

  it("flags a metric no option anywhere moves", () => {
    const warnings = assessScenarioQuality(
      scenarioWith([
        option("one", [
          { metric: "valueOutlook", delta: 5 },
          { metric: "riskExposure", delta: 3 },
        ]),
        option("two", [
          { metric: "valueOutlook", delta: 2 },
          { metric: "riskExposure", delta: -5 },
        ]),
      ]),
    );

    expect(warnings.join(" ")).toMatch(/workforceTrust/);
  });
});

describe("the AI authoring path holds itself to the same bar", () => {
  it("passes the worked example the prompt tells the model to imitate", () => {
    const { design, questions } = blueprintToScenarioRecords(
      SCENARIO_BLUEPRINT_EXAMPLE,
      {
        id: "example-check",
        baseScenario: blankBaseScenario,
        timestamp: "2026-07-28T00:00:00.000Z",
      },
    );

    expect(
      assessScenarioQuality(
        materializeScenarioDesign(design, blankBaseScenario, questions),
      ),
    ).toEqual([]);
  });

  it("tells the model what makes a decision worth offering", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A retailer scaling AI across stores.",
    });

    expect(prompt).toMatch(/dominated/i);
    expect(prompt).toMatch(/delayedEffects.*every option|every option.*delayed/is);
    expect(prompt).toMatch(/workforceTrust/);
  });

  it("tells the model that the moves have to change between stages", () => {
    const prompt = buildScenarioBlueprintPrompt({
      description: "A retailer scaling AI across stores.",
    });

    expect(prompt).toMatch(/stage to stage/i);
    expect(prompt).toMatch(/partner/i);
    expect(prompt).toMatch(/redirect/i);
  });
});
