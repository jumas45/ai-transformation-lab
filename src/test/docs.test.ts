/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import { DATE_REPLIES } from "../scenario-deadlines";
import { builtInScenarios } from "../scenario-packs";
import { MAX_SCENARIO_STAGES, MIN_SCENARIO_STAGES } from "../scenario-designer";

const files = import.meta.glob<string>(
  ["../../README.md", "../../docs/*.md"],
  { query: "?raw", import: "default", eager: true },
);
const read = (name: string) =>
  Object.entries(files).find(([path]) => path.endsWith(name))![1];

describe("the docs match the app", () => {
  it.each(["README.md", "SCENARIO_PACKS.md"])(
    "%s lists every built-in scenario with its number of stages",
    (name) => {
      const rows = read(name).split("\n").filter((line) => line.startsWith("|"));
      const missing = builtInScenarios.filter(
        ({ title, stages }) =>
          !rows.some((row) => row.includes(title) && row.endsWith(`| ${stages.length} |`)),
      );
      expect(missing.map(({ title }) => title)).toEqual([]);
    },
  );

  it.each(["README.md", "SCENARIO_PACKS.md"])(
    "%s names the scenarios where a player can ask to move a date",
    (name) => {
      const offering = builtInScenarios.filter(({ id }) => id in DATE_REPLIES);
      expect(offering.length).toBeGreaterThan(0);
      const passage = read(name).split(/\n(?=\n|- |\|)/)
        .find((part) => /ask to move/i.test(part)) ?? "";
      expect(offering.filter(({ title }) => !passage.includes(title))).toEqual([]);
    },
  );

  it.each(["README.md", "MVP.md", "SCENARIO_DESIGNER.md"])(
    "%s gives the real limit on stages",
    (name) => {
      expect(read(name)).toContain(`${MIN_SCENARIO_STAGES}–${MAX_SCENARIO_STAGES}`);
    },
  );
});
