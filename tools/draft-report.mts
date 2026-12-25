/**
 * Measures a scenario written outside the app, from the JSON an assistant
 * returned: whether it imports, what the app would warn about, how far each
 * favored option leads, and how often each shortcut wins.
 *
 *   npx vite-node tools/draft-report.mts path/to/draft.json
 *
 * See tools/README.md. Not part of the build. A test runs it on one draft.
 */
import { readFileSync } from "node:fs";
import {
  importScenarioBlueprint,
  parseScenarioBlueprint,
} from "../src/scenario-blueprint.ts";
import { materializeScenarioDesign } from "../src/scenario-designer.ts";
import { METRIC_KEYS, outcomeVector } from "../src/scenario-quality.ts";
import { habitPassRates } from "../src/scenario-rules.ts";
import { blankBaseScenario } from "../src/scenario.ts";
import type { DecisionOption } from "../src/scenario.ts";

/** What the prompt asks for. */
const LEAD = { min: 10, max: 20 };
const CLEAR_WIN = 4;

const net = (option: DecisionOption) =>
  Object.values(outcomeVector(option)).reduce((sum, value) => sum + value, 0);

const path = process.argv[2];
if (!path) {
  console.error("Give the path to a JSON file.");
  process.exit(1);
}

const raw = readFileSync(path, "utf8");
const result = importScenarioBlueprint(raw, {
  id: "draft-report",
  baseScenario: blankBaseScenario,
  timestamp: "draft-report",
});

if (!result.ok) {
  console.log(`REJECTED. ${result.errors.length} errors:`);
  for (const error of result.errors) console.log(`  - ${error}`);
} else {
  const { design, questions, warnings } = result;
  console.log(parseScenarioBlueprint(raw).blueprint!.title);
  console.log(`imports: yes, ${questions.length} questions`);
  console.log(`warnings: ${warnings.length}`);
  for (const warning of warnings) console.log(`  - ${warning}`);

  const leads: number[] = [];
  let winsNothing = 0;
  console.log("\nHow far each favored option leads");
  for (const { round } of questions) {
    const favored = round.options.find(({ id }) => id === round.evidenceFavors);
    console.log(`  ${round.title} (${round.deadline ?? "no date"})`);
    if (!favored) {
      console.log("    no evidenceFavors, so there is nothing to compare");
      continue;
    }
    const best = outcomeVector(favored);
    for (const option of round.options) {
      if (option === favored) continue;
      const lead = net(favored) - net(option);
      const mine = outcomeVector(option);
      const wins = METRIC_KEYS.filter((key) => mine[key] - best[key] >= CLEAR_WIN);
      leads.push(lead);
      if (wins.length === 0) winsNothing += 1;
      console.log(
        `    leads "${option.title}" by ${lead}, which clearly wins ${wins.join(", ") || "nothing"}`.replace(
          "clearly wins nothing",
          "wins nothing clearly",
        ),
      );
    }
  }

  const inRange = leads.filter((lead) => lead >= LEAD.min && lead <= LEAD.max);
  const sorted = [...leads].sort((a, b) => a - b);
  console.log(`\nleads of ${LEAD.min} to ${LEAD.max}: ${inRange.length} of ${leads.length}`);
  if (sorted.length > 0) {
    console.log(
      `smallest ${sorted[0]}, middle ${sorted[Math.floor(sorted.length / 2)]}, largest ${sorted[sorted.length - 1]}`,
    );
  }
  console.log(`options that win nothing clearly: ${winsNothing} of ${leads.length}`);

  console.log("\nHow often a shortcut meets every goal");
  const scenario = materializeScenarioDesign(design, blankBaseScenario, questions);
  for (const { name, passed, games } of habitPassRates(scenario, 100)) {
    console.log(`  ${name}: ${Math.round((passed / games) * 100)}%`);
  }
}
