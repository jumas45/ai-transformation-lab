import { describe, expect, it } from "vitest";
import { parseMarkdown } from "../markdown";

describe("parseMarkdown", () => {
  it("reads heading levels", () => {
    expect(parseMarkdown("## Strengths\n### First 30 days")).toEqual([
      { kind: "heading", level: 2, spans: [{ kind: "text", text: "Strengths" }] },
      {
        kind: "heading",
        level: 3,
        spans: [{ kind: "text", text: "First 30 days" }],
      },
    ]);
  });

  it("joins consecutive lines into one paragraph and splits on a blank line", () => {
    const blocks = parseMarkdown("First line\nsecond line\n\nNew paragraph");

    expect(blocks).toEqual([
      {
        kind: "paragraph",
        spans: [{ kind: "text", text: "First line second line" }],
      },
      { kind: "paragraph", spans: [{ kind: "text", text: "New paragraph" }] },
    ]);
  });

  it("collects dash and asterisk bullets into one unordered list", () => {
    const blocks = parseMarkdown("- first\n* second\n+ third");

    expect(blocks).toEqual([
      {
        kind: "list",
        ordered: false,
        items: [
          [{ kind: "text", text: "first" }],
          [{ kind: "text", text: "second" }],
          [{ kind: "text", text: "third" }],
        ],
      },
    ]);
  });

  it("collects numbered items into an ordered list", () => {
    const blocks = parseMarkdown("1. first\n2) second");

    expect(blocks).toEqual([
      {
        kind: "list",
        ordered: true,
        items: [
          [{ kind: "text", text: "first" }],
          [{ kind: "text", text: "second" }],
        ],
      },
    ]);
  });

  it("treats an indented bullet as an item of the same list", () => {
    const blocks = parseMarkdown("- outer\n  - inner");

    expect(blocks).toEqual([
      {
        kind: "list",
        ordered: false,
        items: [
          [{ kind: "text", text: "outer" }],
          [{ kind: "text", text: "inner" }],
        ],
      },
    ]);
  });

  it("marks bold, italic, and inline code spans", () => {
    const [block] = parseMarkdown(
      "**Prudent capital:** you kept *most* of `budgetRemaining`.",
    );

    expect(block).toEqual({
      kind: "paragraph",
      spans: [
        { kind: "strong", text: "Prudent capital:" },
        { kind: "text", text: " you kept " },
        { kind: "em", text: "most" },
        { kind: "text", text: " of " },
        { kind: "code", text: "budgetRemaining" },
        { kind: "text", text: "." },
      ],
    });
  });

  it("marks spans inside headings and list items", () => {
    const blocks = parseMarkdown("## The **real** risk\n- **Round 3:** slipped");

    expect(blocks[0]).toEqual({
      kind: "heading",
      level: 2,
      spans: [
        { kind: "text", text: "The " },
        { kind: "strong", text: "real" },
        { kind: "text", text: " risk" },
      ],
    });
    expect(blocks[1]).toEqual({
      kind: "list",
      ordered: false,
      items: [
        [
          { kind: "strong", text: "Round 3:" },
          { kind: "text", text: " slipped" },
        ],
      ],
    });
  });

  it("leaves an unmatched asterisk as literal text", () => {
    expect(parseMarkdown("2 * 3 costs *")).toEqual([
      { kind: "paragraph", spans: [{ kind: "text", text: "2 * 3 costs *" }] },
    ]);
  });

  it("keeps a fenced code block verbatim, including its blank lines", () => {
    const blocks = parseMarkdown("```json\n{\n\n  \"a\": 1\n}\n```");

    expect(blocks).toEqual([
      { kind: "code", text: '{\n\n  "a": 1\n}' },
    ]);
  });

  it("closes an unterminated fence at the end of the response", () => {
    expect(parseMarkdown("```\nstill code")).toEqual([
      { kind: "code", text: "still code" },
    ]);
  });

  it("reads a horizontal rule", () => {
    expect(parseMarkdown("above\n\n---\n\nbelow")).toEqual([
      { kind: "paragraph", spans: [{ kind: "text", text: "above" }] },
      { kind: "rule" },
      { kind: "paragraph", spans: [{ kind: "text", text: "below" }] },
    ]);
  });

  it("returns nothing for blank input", () => {
    expect(parseMarkdown("   \n\n  ")).toEqual([]);
  });
});
