/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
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

  it.each(["README.md", "MVP.md", "SCENARIO_DESIGNER.md"])(
    "%s gives the real limit on stages",
    (name) => {
      expect(read(name)).toContain(`${MIN_SCENARIO_STAGES}–${MAX_SCENARIO_STAGES}`);
    },
  );
});
