# ADR-0020: Dependency-free markdown rendering for pasted reviews

- Status: Accepted
- Date: 2026-07-26

## Context

The AI review prompt (ADR-0019) asks the assistant for markdown under four fixed
headings, and every assistant answers in markdown: `##` headings, `-`/`*` bullets, `**`
emphasis, and backticked metric names. Displayed as preformatted text, a real response
reads as raw source — `## Strengths`, `* **Round 3:**` — which undercuts the point of a
board-ready page.

Two ways to fix it: pull in a markdown library (`marked`, `markdown-it`, plus a sanitizer)
and render HTML, or read the small subset ourselves. The content is text a user pastes in
from a third-party model, so an HTML path would need sanitizing to be safe, and the app
currently ships with no runtime dependency beyond React and Zustand.

## Decision

Add `src/markdown.ts`, a pure reader that turns a response into typed blocks — heading,
paragraph, list (ordered or not), fenced code, rule — with inline spans for bold, italic,
and inline code. `MarkdownView` renders those blocks as React elements.

- **No HTML is ever produced from pasted text.** There is no `dangerouslySetInnerHTML`, so
  markup in a response is displayed as text and script injection is not possible. This is
  the main reason to prefer a reader over a library.
- The subset is deliberately narrow: what our own prompt asks for, plus fenced code and
  rules. Emphasis may not open or close against whitespace, so arithmetic like `2 * 3`
  stays literal. Underscores are not emphasis markers, because metric names and ids carry
  them more often than emphasis does. Nested list items are flattened to one level.
  Links, tables, and blockquotes are not parsed and render as their source text.
- Review headings render one level down (`##` becomes `h3`), because the card holding a
  review already owns the `h2`.

## Consequences

- No new dependency, no sanitizer, no bundle growth, and the reader is a pure function
  with unit tests rather than a black box.
- Unsupported syntax degrades to visible source text. If a construct starts showing up in
  real responses often enough to matter, the fix is to extend the reader, not to swap in a
  library — but swapping is still possible later, and only `MarkdownView` would change.
- The reader is generic enough to reuse anywhere else the app needs to display markdown;
  it knows nothing about reviews.
