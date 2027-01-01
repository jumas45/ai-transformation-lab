import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HelpPage from "../HelpPage";

function renderHelp() {
  return render(<HelpPage onBack={() => {}} />);
}

describe("HelpPage readability", () => {
  it("presents the run flow as an ordered list with a labelled term per step", () => {
    renderHelp();
    const steps = screen.getByRole("list", { name: /how a run progresses/i });
    const items = within(steps).getAllByRole("listitem");

    expect(items).toHaveLength(6);
    for (const item of items) {
      expect(item.querySelector("strong")).not.toBeNull();
    }
  });

  it("breaks the scoring rules into a labelled list instead of stacked paragraphs", () => {
    renderHelp();
    const rules = screen.getByRole("list", { name: /scoring rules/i });
    const terms = within(rules)
      .getAllByRole("listitem")
      .map((item) => item.querySelector("strong")?.textContent);

    expect(terms).toEqual([
      "Direction",
      "Weighting",
      "Rounding",
      "Range",
      "Customizing",
    ]);
  });

  it("gives every authoring building block a bold lead-in term", () => {
    renderHelp();
    const blocks = screen.getByRole("list", {
      name: /question building blocks/i,
    });
    const terms = within(blocks)
      .getAllByRole("listitem")
      .map((item) => item.querySelector("strong")?.textContent);

    expect(terms).toEqual([
      "Evidence",
      "Dates",
      "Choices",
      "Immediate effects",
      "Delayed effects",
      "Tags and mappings",
      "Practical actions",
    ]);
  });

  it("lists the authoring pitfalls to avoid as discrete items", () => {
    renderHelp();
    const pitfalls = screen.getByRole("list", { name: /pitfalls to avoid/i });

    expect(within(pitfalls).getAllByRole("listitem")).toHaveLength(3);
  });

  it("lists the three success conditions separately", () => {
    renderHelp();
    const conditions = screen.getByRole("list", {
      name: /success conditions/i,
    });

    expect(within(conditions).getAllByRole("listitem")).toHaveLength(3);
  });

  it("keeps the back control available", () => {
    renderHelp();
    expect(
      screen.getByRole("button", { name: /back to start new/i }),
    ).toBeTruthy();
  });
});
