import { describe, expect, it } from "vitest";
import {
  buildBlueprintFixPrompt,
  buildScenarioBlueprintPrompt,
  importScenarioBlueprint,
  SCENARIO_BLUEPRINT_EXAMPLE,
  type BlueprintOption,
  type ScenarioBlueprint,
} from "../scenario-blueprint";
import {
  cloneQuestion,
  materializeScenarioDesign,
} from "../scenario-designer";
import { getScenarioThresholdGuidance } from "../engine";
import { applyMemory } from "../choice-memory";
import { blankBaseScenario } from "../scenario";
import { builtInScenarios } from "../scenario-packs";
import { assessScenarioRules } from "../scenario-rules";

const OPTIONS = {
  id: "rules-check",
  baseScenario: blankBaseScenario,
  timestamp: "2026-12-25T00:00:00.000Z",
};

function load(change: (draft: ScenarioBlueprint) => void = () => undefined) {
  const draft = structuredClone(SCENARIO_BLUEPRINT_EXAMPLE);
  change(draft);
  const result = importScenarioBlueprint(JSON.stringify(draft), OPTIONS);
  if (!result.ok) throw new Error(result.errors.join(" "));
  return {
    ...result,
    text: result.warnings.join("\n"),
    scenario: materializeScenarioDesign(result.design, blankBaseScenario, result.questions),
  };
}
const questions = (draft: ScenarioBlueprint) => draft.stages.flatMap((s) => s.questions);

describe("an imported scenario is held to the built-in rules", () => {
  it("finds nothing wrong with the example the prompt ships", () => {
    expect(load().warnings).toEqual([]);
  });

  it.each(builtInScenarios.map((s) => [s.id, s] as const))(
    "finds nothing wrong with %s",
    (_id, scenario) => expect(assessScenarioRules(scenario)).toEqual([]),
  );

  it("says so when one habit wins", () => {
    const { text } = load((draft) => {
      for (const q of questions(draft)) {
        const fast = q.options.find((o) => o.tags?.includes("speed"))!;
        fast.effects = [
          { metric: "valueOutlook", delta: 15 }, { metric: "deliveryMomentum", delta: 15 },
          { metric: "workforceTrust", delta: 15 }, { metric: "governanceMaturity", delta: 15 },
          { metric: "technicalResilience", delta: 15 }, { metric: "leadershipAlignment", delta: 15 },
          { metric: "riskExposure", delta: -15 }, { metric: "transformationDebt", delta: -15 },
        ];
      }
    });
    expect(text).toMatch(/Always choosing the fast option meets every goal/);
  });

  it("says so when the sound option is always listed first", () => {
    const { text } = load((draft) => {
      for (const q of questions(draft)) {
        const [sound] = q.options.splice(q.evidenceFavors! - 1, 1);
        q.options.unshift(sound);
        q.evidenceFavors = 1;
      }
    });
    expect(text).toMatch(/first option listed/);
  });

  it("says so when money never runs out, or always does", () => {
    expect(load((d) => { d.startingCapital = 900_000_000; }).text).toMatch(/Money never runs out/);
    expect(load((d) => { d.startingCapital = 100_000; }).text).toMatch(/careful player would still run out/);
  });

  it("says so when nothing has a deadline", () => {
    const { text } = load((draft) => {
      for (const q of questions(draft)) {
        delete q.deadline;
        q.briefing = "Leaders disagree.";
        q.evidence = [{ type: "brief", title: "Note", summary: "A note.", detail: "Details." }];
      }
    });
    expect(text).toMatch(/waiting never costs anything/);
  });

  it("says so when every date is real, or every date can move", () => {
    const all = (kind: "real" | "movable") =>
      load((d) => questions(d).forEach((q) => { if (q.deadline) q.deadline = kind; })).text;
    expect(all("real")).toMatch(/Every deadline is real/);
    expect(all("movable")).toMatch(/Every deadline can move/);
  });

  it("catches a real date that costs nothing to miss and a movable one worth rushing", () => {
    const { text } = load((draft) => {
      for (const q of questions(draft)) {
        if (q.deadline) q.deadline = q.deadline === "real" ? "movable" : "real";
      }
    });
    expect(text).toMatch(/missing it costs nothing/);
    expect(text).toMatch(/rushing to meet it still pays/);
  });

  it("catches a movable date given away before the choice", () => {
    const { text } = load((draft) => {
      questions(draft).find((q) => q.deadline === "movable")!.briefing += " The deadline can move.";
    });
    expect(text).toMatch(/says outright that its date can move/);
  });

  it("catches a briefing that repeats what the date card says", () => {
    const { text } = load((draft) => {
      const q = questions(draft).find((item) => item.deadline === "real")!;
      q.briefing += ` ${q.evidence.find((e) => e.title === "The date")!.detail}`;
    });
    expect(text).toMatch(/repeats what “The date” says/);
  });

  it("catches an option that repeats what missing the date would cost", () => {
    const { text } = load((draft) => {
      const q = questions(draft).find((item) => item.deadline === "real")!;
      q.evidence.find((e) => e.title === "The date")!.detail += " Missing it costs $11 million.";
      q.options[1].tradeoff = "Saves the $11 million contract.";
    });
    expect(text).toMatch(/shows \$11 million outside “The date”/);
  });

  it("catches date cards that look different, or are missing", () => {
    const card = (d: ScenarioBlueprint) =>
      questions(d).find((q) => q.deadline === "movable")!.evidence.find((e) => e.title === "The date")!;
    expect(load((d) => { card(d).summary = "Soft target."; }).text).toMatch(/summaries differ/);
    expect(load((d) => { card(d).title = "Calendar"; }).text).toMatch(/no evidence item titled/);
  });

  it("says so when following the evidence does not pay", () => {
    const { text } = load((draft) => {
      for (const q of questions(draft)) q.evidenceFavors = (q.evidenceFavors! % q.options.length) + 1;
    });
    expect(text).toMatch(/Following the evidence/);
  });

  it("rejects a favored option or a deadline kind that does not exist", () => {
    const broken = structuredClone(SCENARIO_BLUEPRINT_EXAMPLE);
    questions(broken)[0].evidenceFavors = 9;
    (questions(broken)[0] as { deadline: string }).deadline = "soon";
    const result = importScenarioBlueprint(JSON.stringify(broken), OPTIONS);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.join(" ")).toMatch(/evidenceFavors/);
    expect(result.errors.join(" ")).toMatch(/deadline/);
  });
});

describe("goals in an imported scenario", () => {
  it("come from what this scenario can reach, not from the blank template", () => {
    const { design, scenario } = load();
    expect(design.thresholdGuidance).toEqual(
      getScenarioThresholdGuidance({ ...scenario, thresholdGuidance: undefined }),
    );
  });

  it("keep the author's own limits when the JSON sets them", () => {
    const own = {
      successThreshold: { min: 51, max: 60 }, riskLimit: { min: 40, max: 60 },
      workforceFloor: { min: 45, max: 55 }, debtLimit: { min: 40, max: 60 },
    };
    expect(load((d) => { d.thresholdGuidance = own; }).design.thresholdGuidance).toEqual(own);
  });
});

describe("choice memory in an imported scenario", () => {
  it("lets an executive bring up an earlier choice and changes what an option does", () => {
    const { scenario } = load();
    const later = scenario.rounds.find((r) => r.recall)!;
    const theme = later.recall!.theme;
    const earlier = scenario.rounds[0].options.find((o) => o.marks?.[theme] === -1)!;
    const seen = applyMemory(later, [earlier]);
    expect(seen.memory?.note).toBe(later.recall!.gap.note);
    expect(seen.options.map((o) => o.effects)).not.toEqual(later.options.map((o) => o.effects));
    expect(seen.options.map((o) => o.budgetCost)).toEqual(later.options.map((o) => o.budgetCost));
  });

  it("still changes the options after a question is copied", () => {
    const { scenario, questions: saved } = load();
    const source = saved.find((q) => q.round.recall)!;
    const copy = cloneQuestion(source, "a-copy", OPTIONS.timestamp).round;
    const theme = copy.recall!.theme;
    const earlier = scenario.rounds[0].options.find((o) => o.marks?.[theme] === -1)!;
    const seen = applyMemory(copy, [earlier]);
    expect(seen.options.map((o) => o.effects)).not.toEqual(copy.options.map((o) => o.effects));
    expect(copy.options.map((o) => o.id)).toContain(copy.evidenceFavors);
  });

  it("says so when nobody remembers, or nothing earlier can trigger the memory", () => {
    expect(load((d) => d.stages.forEach((s) => { delete s.memory; })).text).toMatch(/will not bring up earlier choices/);
    expect(load((d) => questions(d).forEach((q) => q.options.forEach((o) => { delete o.marks; }))).text)
      .toMatch(/no earlier option builds or weakens/);
  });

  it("rejects an unknown theme", () => {
    const broken = structuredClone(SCENARIO_BLUEPRINT_EXAMPLE);
    (broken.stages[1].memory as { theme: string }).theme = "vibes";
    const result = importScenarioBlueprint(JSON.stringify(broken), OPTIONS);
    expect(result.ok ? "" : result.errors.join(" ")).toMatch(/theme/);
  });
});

describe("the worked example teaches real tradeoffs", () => {
  const worth = (option: BlueprintOption) => {
    const totals: Record<string, number> = {};
    for (const { metric, delta } of [
      ...option.effects,
      ...(option.delayedEffects ?? []).flatMap((delayed) => delayed.effects),
    ]) {
      const sign = metric === "riskExposure" || metric === "transformationDebt" ? -1 : 1;
      totals[metric] = (totals[metric] ?? 0) + sign * delta;
    }
    return totals;
  };
  const net = (option: BlueprintOption) =>
    Object.values(worth(option)).reduce((sum, value) => sum + value, 0);

  it.each(questions(SCENARIO_BLUEPRINT_EXAMPLE).map((q) => [q.title, q] as const))(
    "%s: the favored option leads by 10 to 20, and each other option beats it at two things",
    (_title, question) => {
      const favored = question.options[question.evidenceFavors! - 1];
      for (const option of question.options.filter((item) => item !== favored)) {
        const lead = net(favored) - net(option);
        expect(lead, option.title).toBeGreaterThanOrEqual(10);
        expect(lead, option.title).toBeLessThanOrEqual(20);
        const mine = worth(option);
        const theirs = worth(favored);
        const wins = [...new Set([...Object.keys(mine), ...Object.keys(theirs)])]
          .filter((metric) => (mine[metric] ?? 0) - (theirs[metric] ?? 0) >= 4);
        expect(wins.length, option.title).toBeGreaterThanOrEqual(2);
        expect(wins, option.title).toEqual(expect.arrayContaining(option.bestAt!));
      }
    },
  );
});

describe("sending the problems back", () => {
  it("lists every warning and asks for the whole JSON again", () => {
    const prompt = buildBlueprintFixPrompt(["Money never runs out.", "No date."]);
    expect(prompt).toMatch(/- Money never runs out\.\n- No date\./);
    expect(prompt).toMatch(/complete corrected JSON/);
  });

  it("carries the JSON format, so an assistant with an older prompt can follow it", () => {
    const keysIn = (value: unknown): string[] =>
      Array.isArray(value)
        ? value.flatMap(keysIn)
        : value && typeof value === "object"
          ? Object.entries(value).flatMap(([key, inner]) => [key, ...keysIn(inner)])
          : [];
    const keys = new Set([...keysIn(SCENARIO_BLUEPRINT_EXAMPLE), "ownership", "groundwork"]);
    const first = buildScenarioBlueprintPrompt({ description: "A port." }).split("## A complete, valid example")[0];
    const fix = buildBlueprintFixPrompt(["No date."]);
    for (const key of keys) {
      expect(first, key).toContain(`"${key}"`);
      expect(fix, key).toContain(`"${key}"`);
    }
  });
});

describe("pasting what an assistant returned", () => {
  it("accepts JSON inside a code fence or with a sentence around it", () => {
    const json = JSON.stringify(SCENARIO_BLUEPRINT_EXAMPLE);
    expect(importScenarioBlueprint("```json\n" + json + "\n```", OPTIONS).ok).toBe(true);
    expect(importScenarioBlueprint(`Here is your scenario:\n${json}\nEnjoy.`, OPTIONS).ok).toBe(true);
  });
});
