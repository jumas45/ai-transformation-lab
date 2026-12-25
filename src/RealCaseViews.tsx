import type { RealCase } from "./real-cases";

function Sources({ item }: { item: RealCase }) {
  return (
    <p className="case-sources">
      Source:{" "}
      {item.sources.map((source, index) => (
        <span key={source.url}>
          {index > 0 ? "; " : ""}
          <a href={source.url} rel="noopener noreferrer" target="_blank">
            {source.label}
          </a>
        </span>
      ))}
    </p>
  );
}

function Body({ item }: { item: RealCase }) {
  return (
    <>
      <h3>
        {item.title} <small>{item.year}</small>
      </h3>
      <p>{item.happened}</p>
      <p className="case-lesson">{item.lesson}</p>
      <Sources item={item} />
    </>
  );
}

/** Shown after a choice, so it can add to the lesson and not hint at an answer. */
export function RealCaseNote({ item }: { item: RealCase }) {
  return (
    <section aria-label="From the real world" className="real-case">
      <p className="eyebrow">From the real world</p>
      <Body item={item} />
    </section>
  );
}

export function RealCaseList({ items }: { items: RealCase[] }) {
  if (items.length === 0) return null;
  return (
    <section className="real-case-list">
      <div className="section-heading compact">
        <span>From the real world</span>
        <h2>It has happened to others</h2>
      </div>
      <p>
        Your run is invented. These events are not. They sit close to questions
        you faced, and they do not prove any one answer right.
      </p>
      {items.map((item) => (
        <article className="real-case" key={item.id}>
          <Body item={item} />
        </article>
      ))}
    </section>
  );
}
