import { describe, expect, it } from "vitest";
import { getScenarioThresholdGuidance } from "../engine";
import {
  addDecisionChoice,
  addQuestionToScenario,
  addScenarioStage,
  buildBuiltInQuestionLibrary,
  cloneScenarioDesign,
  cloneQuestion,
  createBlankQuestion,
  createBlankScenarioDesign,
  createNextScenarioVersion,
  createNextQuestionVersion,
  createScenarioDesign,
  deactivateScenarioDesign,
  duplicateScenarioStage,
  materializeScenarioDesign,
  moveScenarioStage,
  publishQuestion,
  publishScenarioDesign,
  questionRevisionKey,
  type QuestionRevision,
  reactivateScenarioDesign,
  removeDecisionChoice,
  removeScenarioStage,
  renameScenarioStage,
  selectLibraryStages,
  selectPlayableScenarioDesigns,
  selectReusableQuestions,
  selectUnusedQuestions,
  uniqueQuestionId,
  upgradeScenarioQuestion,
  validateQuestion,
  validateScenarioDesign,
} from "../scenario-designer";
import {
  BLANK_BASE_SCENARIO_ID,
  blankBaseScenario,
  siliconHorizonScenario,
} from "../scenario";
import { DEFAULT_SCORING_WEIGHTS } from "../engine";

const NOW = "2026-07-25T20:00:00.000Z";

// Gives a blank question just enough content to pass publish validation.
function fillBlankQuestion(question: QuestionRevision): QuestionRevision {
  return {
    ...question,
    round: {
      ...question.round,
      title: "First call",
      decision: "Choose a path",
      tension: "Speed versus control",
      stakeholder: "CEO",
      briefing: "The board wants a decision.",
      evidence: question.round.evidence.map((item) => ({
        ...item,
        title: "Board note",
        summary: "Summary",
        detail: "Detail",
      })),
      options: question.round.options.map((option, index) => ({
        ...option,
        title: `Option ${index + 1}`,
        summary: "Summary",
        tradeoff: "Tradeoff",
        effects: [{ metric: "valueOutlook" as const, delta: 3 }],
        framework: "Framework",
        coaching: "Coaching",
        action: "Action",
      })),
    },
  };
}

describe("scenario designer domain", () => {
  it("exposes every built-in question as an immutable version-one library item", () => {
    const library = buildBuiltInQuestionLibrary(siliconHorizonScenario);

    expect(library).toHaveLength(10);
    expect(library.every((item) => item.version === 1)).toBe(true);
    expect(library.every((item) => item.status === "published")).toBe(true);
    expect(library.every((item) => item.origin === "built-in")).toBe(true);
  });

  it("clones a published question into an independent draft", () => {
    const source = buildBuiltInQuestionLibrary(siliconHorizonScenario)[0];
    const cloned = cloneQuestion(source, "fab-value-choice", NOW);

    expect(cloned.questionId).toBe("fab-value-choice");
    expect(cloned.version).toBe(1);
    expect(cloned.status).toBe("draft");
    expect(cloned.origin).toBe("custom");
    expect(cloned.clonedFrom).toEqual({
      questionId: source.questionId,
      version: source.version,
    });
    expect(cloned.round.id).not.toBe(source.round.id);
    expect(source.status).toBe("published");
  });

  it("creates a new draft version without changing the published revision", () => {
    const source = buildBuiltInQuestionLibrary(siliconHorizonScenario)[0];
    const revision = createNextQuestionVersion(source, NOW);

    expect(revision.questionId).toBe(source.questionId);
    expect(revision.version).toBe(2);
    expect(revision.status).toBe("draft");
    expect(source.version).toBe(1);
    expect(source.status).toBe("published");
  });

  it("accepts two decision choices and rejects fewer than two", () => {
    const source = buildBuiltInQuestionLibrary(siliconHorizonScenario)[0];
    const draft = cloneQuestion(source, "incomplete-question", NOW);
    draft.round.options = draft.round.options.slice(0, 2);

    expect(validateQuestion(draft)).not.toContain(
      "Add at least two decision choices.",
    );
    expect(() => publishQuestion(draft, NOW)).not.toThrow();

    draft.round.options = draft.round.options.slice(0, 1);
    expect(validateQuestion(draft)).toContain(
      "Add at least two decision choices.",
    );
  });

  it("keeps a proposed question id when nothing else uses it", () => {
    expect(uniqueQuestionId("fab-value-choice", [])).toBe("fab-value-choice");
  });

  it("suffixes a proposed question id until it no longer collides", () => {
    const taken = ["fab-value-choice", "fab-value-choice-2"];

    expect(uniqueQuestionId("fab-value-choice", taken)).toBe(
      "fab-value-choice-3",
    );
  });

  it("falls back to a generic base when the proposed question id is empty", () => {
    expect(uniqueQuestionId("", [])).toBe("question");
    expect(uniqueQuestionId("", ["question"])).toBe("question-2");
  });

  it("adds and removes choices while preserving unique choice identities", () => {
    const source = buildBuiltInQuestionLibrary(siliconHorizonScenario)[0];
    const draft = cloneQuestion(source, "dynamic-choices", NOW);
    const removedId = draft.round.options[2].id;
    const withTwo = removeDecisionChoice(draft, removedId);
    const withThree = addDecisionChoice(withTwo);

    expect(withTwo.round.options).toHaveLength(2);
    expect(withThree.round.options).toHaveLength(3);
    expect(
      new Set(withThree.round.options.map((option) => option.id)).size,
    ).toBe(3);
    expect(withThree.round.options[2]).toMatchObject({
      title: "",
      summary: "",
      tradeoff: "",
      budgetCost: 0,
      effects: [],
      tags: [],
      framework: "",
      coaching: "",
      action: "",
    });
    expect(() =>
      removeDecisionChoice(withTwo, withTwo.round.options[0].id),
    ).toThrow(/at least two decision choices/i);
  });

  it("removes only the selected choice and preserves all downstream choice data", () => {
    const source = buildBuiltInQuestionLibrary(siliconHorizonScenario)[0];
    const draft = cloneQuestion(source, "remove-one-choice", NOW);
    const removed = draft.round.options[0];
    const retained = structuredClone(draft.round.options.slice(1));

    const result = removeDecisionChoice(draft, removed.id);

    expect(result.round.options).toEqual(retained);
    expect(result.round.options.map((option) => option.id)).not.toContain(
      removed.id,
    );
    expect(draft.round.options).toHaveLength(3);
  });

  it("pins a scenario to a specific question version until explicitly upgraded", () => {
    const library = buildBuiltInQuestionLibrary(siliconHorizonScenario);
    const original = library[0];
    const versionTwo = publishQuestion(
      createNextQuestionVersion(original, NOW),
      NOW,
    );
    let design = createScenarioDesign(
      siliconHorizonScenario,
      "scenario-pinned",
      "Pinned Scenario",
      NOW,
    );

    expect(
      design.questionRefs.some(
        (reference) =>
          questionRevisionKey(reference) === questionRevisionKey(original),
      ),
    ).toBe(true);

    design = upgradeScenarioQuestion(
      design,
      original.questionId,
      original.version,
      versionTwo.version,
      NOW,
    );

    expect(
      design.questionRefs.some(
        (reference) =>
          reference.questionId === original.questionId &&
          reference.version === 2,
      ),
    ).toBe(true);
  });

  it("creates a scenario as the first draft in a stable lineage", () => {
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "scenario-lifecycle",
      "Lifecycle Scenario",
      NOW,
    );

    expect(design).toMatchObject({
      id: "scenario-lifecycle",
      scenarioId: "scenario-lifecycle",
      version: 1,
      status: "draft",
    });
    expect(design.publishedAt).toBeUndefined();
    expect(design.thresholdGuidance).toEqual(
      getScenarioThresholdGuidance(siliconHorizonScenario),
    );
  });

  it("publishes a valid draft without changing the draft object", () => {
    const draft = createScenarioDesign(
      siliconHorizonScenario,
      "scenario-publish",
      "Published Scenario",
      NOW,
    );

    const published = publishScenarioDesign(draft, NOW);

    expect(published.status).toBe("published");
    expect(published.publishedAt).toBe(NOW);
    expect(draft.status).toBe("draft");
  });

  it("inherits scoring weights when cloning a scenario playbook", () => {
    const weightedBase = {
      ...siliconHorizonScenario,
      scoringWeights: {
        valueOutlook: 20,
        deliveryMomentum: 10,
        workforceTrust: 15,
        governanceMaturity: 10,
        technicalResilience: 10,
        leadershipAlignment: 10,
        riskExposure: 15,
        transformationDebt: 10,
      },
    };

    const design = createScenarioDesign(
      weightedBase,
      "weighted-scenario",
      "Weighted Scenario",
      NOW,
    );

    expect(design.scoringWeights).toEqual(weightedBase.scoringWeights);
    expect(design.scoringWeights).not.toBe(weightedBase.scoringWeights);
  });

  it("requires custom scoring weights to total 100 percent", () => {
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "invalid-weights",
      "Invalid Weights",
      NOW,
    );
    design.scoringWeights = {
      valueOutlook: 20,
      deliveryMomentum: 10,
      workforceTrust: 15,
      governanceMaturity: 10,
      technicalResilience: 10,
      leadershipAlignment: 10,
      riskExposure: 15,
      transformationDebt: 5,
    };

    expect(validateScenarioDesign(design)).toContain(
      "Scoring weights must total 100%.",
    );
  });

  it("preserves custom scoring weights in the playable scenario", () => {
    const library = buildBuiltInQuestionLibrary(siliconHorizonScenario);
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "custom-weights",
      "Custom Weights",
      NOW,
    );
    design.scoringWeights = {
      valueOutlook: 20,
      deliveryMomentum: 10,
      workforceTrust: 15,
      governanceMaturity: 10,
      technicalResilience: 10,
      leadershipAlignment: 10,
      riskExposure: 15,
      transformationDebt: 10,
    };

    const playable = materializeScenarioDesign(
      design,
      siliconHorizonScenario,
      library,
    );

    expect(playable.scoringWeights).toEqual(design.scoringWeights);
  });

  it("creates a new draft version while the published version remains playable", () => {
    const published = publishScenarioDesign(
      createScenarioDesign(
        siliconHorizonScenario,
        "scenario-versioned",
        "Versioned Scenario",
        NOW,
      ),
      NOW,
    );

    const next = createNextScenarioVersion(
      published,
      "scenario-versioned-v2",
      NOW,
    );

    expect(next).toMatchObject({
      id: "scenario-versioned-v2",
      scenarioId: "scenario-versioned",
      version: 2,
      status: "draft",
    });
    expect(next.publishedAt).toBeUndefined();
    expect(selectPlayableScenarioDesigns([published, next])).toEqual([
      published,
    ]);
  });

  it("clones a scenario into an independent draft with shared question references", () => {
    const source = publishScenarioDesign(
      createScenarioDesign(
        siliconHorizonScenario,
        "scenario-source",
        "Source Scenario",
        NOW,
      ),
      NOW,
    );

    const cloned = cloneScenarioDesign(
      source,
      "scenario-copy",
      "Source Scenario Copy",
      NOW,
    );

    expect(cloned).toMatchObject({
      id: "scenario-copy",
      scenarioId: "scenario-copy",
      version: 1,
      status: "draft",
      clonedFrom: {
        scenarioId: "scenario-source",
        version: 1,
      },
    });
    expect(cloned.questionRefs).toEqual(source.questionRefs);
    expect(cloned.questionRefs).not.toBe(source.questionRefs);
  });

  it("hides an inactive scenario lineage and restores it when reactivated", () => {
    const published = publishScenarioDesign(
      createScenarioDesign(
        siliconHorizonScenario,
        "scenario-inactive",
        "Inactive Scenario",
        NOW,
      ),
      NOW,
    );
    const inactive = deactivateScenarioDesign(published, NOW);

    expect(selectPlayableScenarioDesigns([inactive])).toEqual([]);

    const reactivated = reactivateScenarioDesign(inactive, NOW);
    expect(selectPlayableScenarioDesigns([reactivated])).toEqual([reactivated]);
  });

  it("uses the newest published version and hides the lineage when its latest revision is inactive", () => {
    const versionOne = publishScenarioDesign(
      createScenarioDesign(
        siliconHorizonScenario,
        "scenario-latest",
        "Latest Scenario",
        NOW,
      ),
      NOW,
    );
    const versionTwo = publishScenarioDesign(
      createNextScenarioVersion(
        versionOne,
        "scenario-latest-v2",
        NOW,
      ),
      NOW,
    );
    const inactive = deactivateScenarioDesign(versionTwo, NOW);

    expect(selectPlayableScenarioDesigns([versionOne, versionTwo])).toEqual([
      versionTwo,
    ]);
    expect(selectPlayableScenarioDesigns([versionOne, inactive])).toEqual([]);
  });

  it("keeps a lineage hidden when an inactive revision has a newer draft", () => {
    const versionOne = publishScenarioDesign(
      createScenarioDesign(
        siliconHorizonScenario,
        "scenario-hidden-draft",
        "Hidden Draft Scenario",
        NOW,
      ),
      NOW,
    );
    const versionTwo = publishScenarioDesign(
      createNextScenarioVersion(
        versionOne,
        "scenario-hidden-draft-v2",
        NOW,
      ),
      NOW,
    );
    const versionThree = createNextScenarioVersion(
      versionTwo,
      "scenario-hidden-draft-v3",
      NOW,
    );
    const inactive = deactivateScenarioDesign(versionTwo, NOW);

    expect(
      selectPlayableScenarioDesigns([versionOne, inactive, versionThree]),
    ).toEqual([]);
  });

  it("materializes a playable scenario with a published custom question", () => {
    const builtIns = buildBuiltInQuestionLibrary(siliconHorizonScenario);
    const custom = publishQuestion(
      cloneQuestion(builtIns[0], "custom-fab-opening", NOW),
      NOW,
    );
    let design = createScenarioDesign(
      siliconHorizonScenario,
      "scenario-custom",
      "Custom Fab Scenario",
      NOW,
    );
    design = addQuestionToScenario(design, custom, NOW);

    const playable = materializeScenarioDesign(
      design,
      siliconHorizonScenario,
      [...builtIns, custom],
    );
    const openingQuestionIds = [
      playable.rounds[0].id,
      ...playable.roundVariants.ambition.map((round) => round.id),
    ];

    expect(playable.title).toBe("Custom Fab Scenario");
    expect(openingQuestionIds).toContain(custom.round.id);
  });

  it("adds and renames a stage without changing the original five stages", () => {
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "scenario-six-stages",
      "Six Stage Scenario",
      NOW,
    );

    const withStage = addScenarioStage(
      design,
      {
        id: "operating-model",
        title: "Embed the operating model",
      },
      NOW,
    );
    const renamed = renameScenarioStage(
      withStage,
      "operating-model",
      "Sustain the operating model",
      NOW,
    );

    expect(design.stages).toHaveLength(5);
    expect(renamed.stages).toHaveLength(6);
    expect(renamed.stages[5]).toEqual({
      id: "operating-model",
      title: "Sustain the operating model",
    });
  });

  it("duplicates a stage with its pinned question pool", () => {
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "scenario-duplicate-stage",
      "Duplicate Stage Scenario",
      NOW,
    );

    const duplicated = duplicateScenarioStage(
      design,
      "ambition",
      {
        id: "ambition-follow-up",
        title: "Revisit the ambition",
      },
      NOW,
    );

    expect(duplicated.stages[1]).toEqual({
      id: "ambition-follow-up",
      title: "Revisit the ambition",
    });
    expect(
      duplicated.questionRefs.filter(
        (reference) => reference.stageId === "ambition-follow-up",
      ),
    ).toHaveLength(2);
  });

  it("moves stages while preserving their questions and sequential order", () => {
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "scenario-reordered",
      "Reordered Scenario",
      NOW,
    );

    const moved = moveScenarioStage(design, "board-plan", "up", NOW);

    expect(moved.stages.map((stage) => stage.id)).toEqual([
      "ambition",
      "scale",
      "incident",
      "board-plan",
      "workforce",
    ]);
    expect(
      moved.questionRefs.filter(
        (reference) => reference.stageId === "board-plan",
      ),
    ).toHaveLength(2);
  });

  it("removes only the selected stage and prevents fewer than two stages", () => {
    let design = createScenarioDesign(
      siliconHorizonScenario,
      "scenario-stage-removal",
      "Stage Removal Scenario",
      NOW,
    );

    design = removeScenarioStage(design, "incident", NOW);

    expect(design.stages.map((stage) => stage.id)).not.toContain("incident");
    expect(
      design.questionRefs.some(
        (reference) => reference.stageId === "incident",
      ),
    ).toBe(false);

    design = removeScenarioStage(design, "workforce", NOW);
    design = removeScenarioStage(design, "board-plan", NOW);
    expect(() => removeScenarioStage(design, "scale", NOW)).toThrow(
      /at least two stages/i,
    );
  });

  it("validates the stage limit, unique IDs, titles, and question coverage", () => {
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "scenario-validation",
      "Validated Scenario",
      NOW,
    );
    const missingQuestions = {
      ...design,
      questionRefs: design.questionRefs.filter(
        (reference) => reference.stageId !== "incident",
      ),
    };

    expect(validateScenarioDesign(design)).toEqual([]);
    expect(validateScenarioDesign(missingQuestions)).toContain(
      'Select at least one question for "Respond to a model incident".',
    );
  });

  it("materializes more than five stages in the authored sequence", () => {
    const builtIns = buildBuiltInQuestionLibrary(siliconHorizonScenario);
    let design = createScenarioDesign(
      siliconHorizonScenario,
      "scenario-six-stage-run",
      "Six Stage Run",
      NOW,
    );
    design = duplicateScenarioStage(
      design,
      "board-plan",
      {
        id: "board-follow-up",
        title: "Confirm board commitments",
      },
      NOW,
    );

    const playable = materializeScenarioDesign(
      design,
      siliconHorizonScenario,
      builtIns,
    );

    expect(playable.stages).toHaveLength(6);
    expect(playable.rounds).toHaveLength(6);
    expect(playable.stages[5].id).toBe("board-follow-up");
    expect(playable.rounds[5].sequence).toBe(6);
  });
});

describe("blank scenario authoring", () => {
  it("parents a blank design to the blank canvas, not an industry scenario", () => {
    const design = createBlankScenarioDesign("scenario-blank", "Untitled", NOW);

    expect(design.baseScenarioId).toBe(BLANK_BASE_SCENARIO_ID);
  });

  it("inherits no authored narrative from any built-in scenario", () => {
    const design = createBlankScenarioDesign("scenario-blank", "Untitled", NOW);

    expect(design.summary).toBe("");
    expect(design.mandate).toBe("");
    expect(design.constraints).toEqual([]);
    expect(design.industry).toBe("");
    expect(design.questionRefs).toEqual([]);
  });

  it("uses platform default scoring weights rather than a scenario's own", () => {
    const design = createBlankScenarioDesign("scenario-blank", "Untitled", NOW);

    expect(design.scoringWeights).toEqual(DEFAULT_SCORING_WEIGHTS);
    expect(design.scoringWeights).not.toEqual(
      siliconHorizonScenario.scoringWeights,
    );
  });

  it("leaves threshold guidance unset so it derives from neutral metrics", () => {
    const design = createBlankScenarioDesign("scenario-blank", "Untitled", NOW);

    expect(design.thresholdGuidance).toBeUndefined();
  });

  it("starts with the minimum number of empty stages", () => {
    const design = createBlankScenarioDesign("scenario-blank", "Untitled", NOW);

    expect(design.stages).toHaveLength(2);
    expect(design.stages.every((stage) => stage.id.trim() !== "")).toBe(true);
  });

  // Stage ids are the only key the question library matches on, so two
  // scenarios that share one would offer each other's questions.
  it("scopes stage ids to the design so two blank scenarios never collide", () => {
    const first = createBlankScenarioDesign("scenario-1111", "First", NOW);
    const second = createBlankScenarioDesign("scenario-2222", "Second", NOW);

    const firstIds = first.stages.map((stage) => stage.id);
    const secondIds = second.stages.map((stage) => stage.id);

    expect(firstIds.some((id) => secondIds.includes(id))).toBe(false);
  });

  it("keeps blank stage ids unique within the design", () => {
    const design = createBlankScenarioDesign("scenario-blank", "Untitled", NOW);

    expect(new Set(design.stages.map((stage) => stage.id)).size).toBe(
      design.stages.length,
    );
  });

  it("materializes a blank-parented design without industry scenario content", () => {
    const blank = createBlankScenarioDesign("scenario-blank", "Untitled", NOW);
    const question = publishQuestion(
      fillBlankQuestion(createBlankQuestion("stage-1", 1, "blank-q1", NOW)),
      NOW,
    );
    const design = {
      ...blank,
      industry: "Public sector",
      mandate: "Deliver in two quarters.",
      constraints: ["Thin data"],
      stages: [blank.stages[0]],
      questionRefs: [
        { questionId: "blank-q1", version: 1, stageId: blank.stages[0].id },
      ],
    };

    const playable = materializeScenarioDesign(design, blankBaseScenario, [
      question,
    ]);

    expect(playable.industry).toBe("Public sector");
    expect(playable.mandate).toBe("Deliver in two quarters.");
    expect(playable.constraints).toEqual(["Thin data"]);
    expect(playable.rounds).toHaveLength(1);
    expect(playable.rounds[0].title).toBe("First call");
  });
});

describe("selectReusableQuestions", () => {
  const published = (questionId: string, title: string): QuestionRevision => {
    const question = publishQuestion(
      fillBlankQuestion(createBlankQuestion("stage-x", 1, questionId, NOW)),
      NOW,
    );
    return { ...question, round: { ...question.round, title } };
  };

  const sourceUsing = (title: string, ...questionIds: string[]) => ({
    title,
    questionRefs: questionIds.map((questionId) => ({
      questionId,
      version: 1,
    })),
  });

  it("names the scenario a reusable question comes from", () => {
    const question = published("q-one", "Break the deadlock");

    const reusable = selectReusableQuestions(
      [question],
      [sourceUsing("Silicon Horizon", "q-one")],
      [],
    );

    expect(reusable).toHaveLength(1);
    expect(reusable[0].question.questionId).toBe("q-one");
    expect(reusable[0].sourceTitles).toEqual(["Silicon Horizon"]);
  });

  it("reports every scenario using the same question", () => {
    const question = published("q-one", "Break the deadlock");

    const reusable = selectReusableQuestions(
      [question],
      [
        sourceUsing("Cloud Velocity", "q-one"),
        sourceUsing("Silicon Horizon", "q-one"),
      ],
      [],
    );

    expect(reusable[0].sourceTitles).toEqual([
      "Cloud Velocity",
      "Silicon Horizon",
    ]);
  });

  it("still offers a question that no scenario uses yet", () => {
    const reusable = selectReusableQuestions(
      [published("q-orphan", "Unused question")],
      [],
      [],
    );

    expect(reusable).toHaveLength(1);
    expect(reusable[0].sourceTitles).toEqual([]);
  });

  it("omits unpublished questions", () => {
    const draft = createBlankQuestion("stage-x", 1, "q-draft", NOW);

    expect(selectReusableQuestions([draft], [], [])).toEqual([]);
  });

  it("omits revisions the stage already pins", () => {
    const question = published("q-one", "Break the deadlock");

    const reusable = selectReusableQuestions(
      [question, published("q-two", "Scale the wins")],
      [],
      [questionRevisionKey(question)],
    );

    expect(reusable).toHaveLength(1);
    expect(reusable[0].question.questionId).toBe("q-two");
  });

  it("orders by source scenario then question title", () => {
    const reusable = selectReusableQuestions(
      [
        published("q-c", "Zebra"),
        published("q-a", "Apple"),
        published("q-b", "Mango"),
      ],
      [sourceUsing("Silicon Horizon", "q-c"), sourceUsing("Cloud Velocity", "q-b")],
      [],
    );

    expect(
      reusable.map((entry) => [
        entry.sourceTitles[0] ?? "",
        entry.question.round.title,
      ]),
    ).toEqual([
      ["", "Apple"],
      ["Cloud Velocity", "Mango"],
      ["Silicon Horizon", "Zebra"],
    ]);
  });
});

describe("selectUnusedQuestions", () => {
  const published = (questionId: string, title: string): QuestionRevision => {
    const question = publishQuestion(
      fillBlankQuestion(createBlankQuestion("stage-x", 1, questionId, NOW)),
      NOW,
    );
    return { ...question, round: { ...question.round, title } };
  };

  it("lists a custom question no scenario references", () => {
    const orphan = published("q-orphan", "Nobody uses me");

    expect(
      selectUnusedQuestions([orphan], []).map((q) => q.questionId),
    ).toEqual(["q-orphan"]);
  });

  it("omits a question a scenario still references", () => {
    const used = published("q-used", "In use");
    const orphan = published("q-orphan", "Nobody uses me");

    expect(
      selectUnusedQuestions(
        [used, orphan],
        [{ questionId: "q-used", version: 1 }],
      ).map((q) => q.questionId),
    ).toEqual(["q-orphan"]);
  });

  // Otherwise a question would appear twice: under its stage and again here.
  it("omits a question already listed under a stage on screen", () => {
    const shown = published("q-shown", "Listed under its stage");
    const hidden = published("q-hidden", "Listed nowhere");

    expect(
      selectUnusedQuestions(
        [{ ...shown, stageId: "ambition" }, { ...hidden, stageId: "stage-9" }],
        [],
        ["ambition"],
      ).map((q) => q.questionId),
    ).toEqual(["q-hidden"]);
  });

  it("omits built-in questions, which belong to their own pack", () => {
    const builtIns = buildBuiltInQuestionLibrary(siliconHorizonScenario);

    expect(selectUnusedQuestions(builtIns, [])).toEqual([]);
  });

  it("treats each revision separately, so a superseded version can be unused", () => {
    const first = published("q-one", "Opening call");
    const second = { ...first, version: 2 };

    const unused = selectUnusedQuestions(
      [first, second],
      [{ questionId: "q-one", version: 1 }],
    );

    expect(unused).toHaveLength(1);
    expect(unused[0].version).toBe(2);
  });

  it("orders by title then version", () => {
    const unused = selectUnusedQuestions(
      [
        { ...published("q-b", "Mango"), version: 2 },
        published("q-c", "Apple"),
        published("q-b", "Mango"),
      ],
      [],
    );

    expect(unused.map((q) => [q.round.title, q.version])).toEqual([
      ["Apple", 1],
      ["Mango", 1],
      ["Mango", 2],
    ]);
  });
});

describe("selectLibraryStages", () => {
  it("lists the base scenario's own stages, unattributed", () => {
    expect(selectLibraryStages(siliconHorizonScenario, [])).toEqual(
      siliconHorizonScenario.stages.map((stage) => ({
        id: stage.id,
        title: stage.title,
      })),
    );
  });

  // The blank canvas has no stages of its own, so a from-scratch or imported
  // scenario's questions would otherwise be listed nowhere.
  it("adds the stages a design brought with it, attributed to that design", () => {
    const design = createBlankScenarioDesign("mine", "My scenario", NOW);

    expect(selectLibraryStages(blankBaseScenario, [design])).toEqual([
      {
        id: design.stages[0].id,
        title: design.stages[0].title,
        scenarioTitle: "My scenario",
      },
      {
        id: design.stages[1].id,
        title: design.stages[1].title,
        scenarioTitle: "My scenario",
      },
    ]);
  });

  it("keeps a stage the base scenario already owns unattributed", () => {
    const design = createScenarioDesign(
      siliconHorizonScenario,
      "clone",
      "Clone",
      NOW,
    );

    expect(selectLibraryStages(siliconHorizonScenario, [design])).toEqual(
      siliconHorizonScenario.stages.map((stage) => ({
        id: stage.id,
        title: stage.title,
      })),
    );
  });

  it("lists a shared stage once, under the first design that declares it", () => {
    const first = createBlankScenarioDesign("first", "First", NOW);
    const second = {
      ...createBlankScenarioDesign("second", "Second", NOW),
      stages: first.stages,
    };

    expect(
      selectLibraryStages(blankBaseScenario, [first, second]).map(
        (stage) => stage.scenarioTitle,
      ),
    ).toEqual(["First", "First"]);
  });
});

describe("blank question authoring", () => {
  it("creates a question with every authored field empty", () => {
    const question = createBlankQuestion("stage-1", 1, "new-question", NOW);

    expect(question.round.title).toBe("");
    expect(question.round.decision).toBe("");
    expect(question.round.tension).toBe("");
    expect(question.round.stakeholder).toBe("");
    expect(question.round.briefing).toBe("");
    expect(
      question.round.evidence.every(
        (item) => `${item.title}${item.summary}${item.detail}` === "",
      ),
    ).toBe(true);
    expect(
      question.round.options.every(
        (option) =>
          `${option.title}${option.summary}${option.tradeoff}${option.framework}${option.coaching}${option.action}` ===
          "",
      ),
    ).toBe(true);
  });

  it("supplies the minimum publishable shape and placement", () => {
    const question = createBlankQuestion("stage-2", 3, "new-question", NOW);

    expect(question.questionId).toBe("new-question");
    expect(question.stageId).toBe("stage-2");
    expect(question.round.sequence).toBe(3);
    expect(question.status).toBe("draft");
    expect(question.origin).toBe("custom");
    expect(question.round.options).toHaveLength(2);
    expect(question.round.evidence).toHaveLength(1);
    expect(question.clonedFrom).toBeUndefined();
  });

  it("does not fail validation for reasons other than empty content", () => {
    const question = createBlankQuestion("stage-1", 1, "new-question", NOW);

    expect(validateQuestion(question)).not.toContain("Add a question ID.");
    expect(validateQuestion(question)).not.toContain(
      "Add at least two decision choices.",
    );
  });
});
