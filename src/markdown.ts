/**
 * A deliberately small markdown reader for the assistant reviews a user pastes
 * in. It covers the subset the review prompt asks for — headings, bullet and
 * numbered lists, bold, italic, inline code, fenced code, and rules — and
 * produces data that a component renders as React elements, so pasted text is
 * never treated as HTML.
 */

export type MarkdownSpan =
  | { kind: "text"; text: string }
  | { kind: "strong"; text: string }
  | { kind: "em"; text: string }
  | { kind: "code"; text: string };

export type MarkdownBlock =
  | { kind: "heading"; level: number; spans: MarkdownSpan[] }
  | { kind: "paragraph"; spans: MarkdownSpan[] }
  | { kind: "list"; ordered: boolean; items: MarkdownSpan[][] }
  | { kind: "code"; text: string }
  | { kind: "rule" };

const HEADING = /^(#{1,6})\s+(.*)$/;
const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const FENCE = /^\s*```/;
// Underscores are left alone: metric names and ids carry them more often than
// emphasis does.
// Emphasis may not open or close against whitespace, so arithmetic like "2 * 3"
// stays literal.
const INLINE = /(\*\*[^*]+\*\*|\*[^\s*](?:[^*\n]*[^\s*])?\*|`[^`\n]+`)/g;

function parseSpans(text: string): MarkdownSpan[] {
  const spans: MarkdownSpan[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(INLINE)) {
    const token = match[0];
    const start = match.index ?? 0;
    if (start > lastIndex) {
      spans.push({ kind: "text", text: text.slice(lastIndex, start) });
    }
    if (token.startsWith("**")) {
      spans.push({ kind: "strong", text: token.slice(2, -2) });
    } else if (token.startsWith("`")) {
      spans.push({ kind: "code", text: token.slice(1, -1) });
    } else {
      spans.push({ kind: "em", text: token.slice(1, -1) });
    }
    lastIndex = start + token.length;
  }

  if (lastIndex < text.length) {
    spans.push({ kind: "text", text: text.slice(lastIndex) });
  }

  return spans;
}

export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: MarkdownSpan[][] } | null = null;

  function closeParagraph() {
    if (paragraph.length === 0) return;
    blocks.push({ kind: "paragraph", spans: parseSpans(paragraph.join(" ")) });
    paragraph = [];
  }

  function closeList() {
    if (!list) return;
    blocks.push({ kind: "list", ordered: list.ordered, items: list.items });
    list = null;
  }

  function closeAll() {
    closeParagraph();
    closeList();
  }

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    if (FENCE.test(line)) {
      closeAll();
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !FENCE.test(lines[index])) {
        code.push(lines[index]);
        index += 1;
      }
      blocks.push({ kind: "code", text: code.join("\n") });
      continue;
    }

    if (line.trim().length === 0) {
      closeAll();
      continue;
    }

    if (RULE.test(line)) {
      closeAll();
      blocks.push({ kind: "rule" });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      closeAll();
      blocks.push({
        kind: "heading",
        level: heading[1].length,
        spans: parseSpans(heading[2].trim()),
      });
      continue;
    }

    const bullet = BULLET.exec(line);
    const numbered = bullet ? null : NUMBERED.exec(line);
    if (bullet || numbered) {
      closeParagraph();
      const ordered = Boolean(numbered);
      if (list && list.ordered !== ordered) closeList();
      // Nesting is flattened: a nested plan item still reads correctly as an
      // item of the same list, and a single level keeps this reader small.
      list = list ?? { ordered, items: [] };
      list.items.push(parseSpans((bullet?.[1] ?? numbered?.[1] ?? "").trim()));
      continue;
    }

    closeList();
    paragraph.push(line.trim());
  }

  closeAll();
  return blocks;
}
