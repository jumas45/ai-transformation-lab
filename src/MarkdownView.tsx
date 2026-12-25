import { createElement, useMemo, type ReactNode } from "react";
import { parseMarkdown, type MarkdownSpan } from "./markdown";

function renderSpans(spans: MarkdownSpan[]): ReactNode[] {
  return spans.map((span, index) => {
    switch (span.kind) {
      case "strong":
        return <strong key={index}>{span.text}</strong>;
      case "em":
        return <em key={index}>{span.text}</em>;
      case "code":
        return <code key={index}>{span.text}</code>;
      default:
        return span.text;
    }
  });
}

export default function MarkdownView({
  className,
  source,
}: {
  className?: string;
  source: string;
}) {
  const blocks = useMemo(() => parseMarkdown(source), [source]);

  return (
    <div className={className ? `markdown-body ${className}` : "markdown-body"}>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case "heading":
            // The card that holds a review already owns the h2, so a review's
            // own "##" starts one level down.
            return createElement(
              `h${Math.min(block.level + 1, 6)}`,
              { key: index },
              renderSpans(block.spans),
            );
          case "list":
            return createElement(
              block.ordered ? "ol" : "ul",
              { key: index },
              block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderSpans(item)}</li>
              )),
            );
          case "code":
            return (
              <pre key={index}>
                <code>{block.text}</code>
              </pre>
            );
          case "rule":
            return <hr key={index} />;
          default:
            return <p key={index}>{renderSpans(block.spans)}</p>;
        }
      })}
    </div>
  );
}
