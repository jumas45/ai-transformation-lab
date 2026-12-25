import type { DecisionRecord, GameMetrics } from "./engine";
import {
  EXECUTIVES,
  reactionsTo,
  speakerFor,
  stanceFor,
  supportFrom,
  titleIn,
  type Executive,
} from "./executives";
import type { ScenarioRound } from "./scenario";

const toneOf = (support: number) =>
  support >= 60 ? "backs" : support >= 45 ? "undecided" : "doubts";

function Person({
  executive,
  scenarioId,
}: {
  executive: Executive;
  scenarioId: string;
}) {
  return (
    <>
      <i aria-hidden="true" className={`executive-badge ${executive.id}`}>
        {executive.initials}
      </i>
      <span className="executive-name">
        <strong>{executive.name}</strong>
        <small>{titleIn(executive, scenarioId)}</small>
      </span>
    </>
  );
}

const movement = (change: number) =>
  change === 0 ? "no change" : `${change > 0 ? "up" : "down"} ${Math.abs(change)}`;

/** Where each executive stands now, beside the scores they are reading. */
export function ExecutivePanel({
  metrics,
  before,
  scenarioId,
}: {
  metrics: GameMetrics;
  /** The scores one stage ago, or at the start. */
  before: GameMetrics;
  scenarioId: string;
}) {
  return (
    <section aria-label="Executive team" className="executive-panel">
      <h2>Executive team</h2>
      <ul>
        {EXECUTIVES.map((executive) => {
          const support = supportFrom(executive, metrics);
          const change = support - supportFrom(executive, before);
          return (
            <li key={executive.id}>
              <Person executive={executive} scenarioId={scenarioId} />
              <span className={`executive-stance ${toneOf(support)}`}>
                <strong>{stanceFor(support)}</strong>
                <small>{movement(change)}</small>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="simulated-label">
        Read from your scores. These people are invented.
      </p>
    </section>
  );
}

function Quote({
  executive,
  scenarioId,
  line,
  quoted = true,
  tone,
}: {
  executive: Executive;
  scenarioId: string;
  line: string;
  quoted?: boolean;
  tone: "for" | "against";
}) {
  return (
    <figure className={`executive-quote ${tone}`}>
      <figcaption>
        <Person executive={executive} scenarioId={scenarioId} />
      </figcaption>
      {quoted ? <blockquote>“{line}”</blockquote> : <p>{line}</p>}
    </figure>
  );
}

/** How the room took the decision just made. */
export function ExecutiveReactions({
  decision,
  scenarioId,
}: {
  decision: DecisionRecord;
  scenarioId: string;
}) {
  const reactions = reactionsTo(decision);
  if (reactions.length === 0) return null;
  return (
    <section aria-label="How the executives reacted" className="executive-reactions">
      {reactions.map((reaction) => (
        <Quote
          executive={reaction.executive}
          key={reaction.executive.id}
          line={reaction.line}
          scenarioId={scenarioId}
          tone={reaction.favorable ? "for" : "against"}
        />
      ))}
    </section>
  );
}

/** Someone brings up a pattern in the player's earlier choices. */
export function MemoryNote({
  memory,
  scenarioId,
}: {
  memory: NonNullable<ScenarioRound["memory"]>;
  scenarioId: string;
}) {
  return (
    <section aria-label="What your earlier choices changed" className="memory-note">
      <Quote
        executive={speakerFor(memory.theme)}
        line={memory.note}
        quoted={!memory.reported}
        scenarioId={scenarioId}
        tone={memory.kind === "strength" ? "for" : "against"}
      />
      <p className="memory-cause">{memory.lead}</p>
    </section>
  );
}

/** The end of the run, person by person. */
export function ExecutiveVerdicts({
  start,
  final,
  lastDecision,
  scenarioId,
}: {
  start: GameMetrics;
  final: GameMetrics;
  /** It goes straight to the report, so its reactions are shown here. */
  lastDecision: DecisionRecord;
  scenarioId: string;
}) {
  return (
    <section className="executive-verdicts">
      <div className="section-heading compact">
        <span>The room</span>
        <h2>Who would back your next request</h2>
      </div>
      <p>On your last decision, “{lastDecision.optionTitle}”:</p>
      <ExecutiveReactions decision={lastDecision} scenarioId={scenarioId} />
      <ul>
        {EXECUTIVES.map((executive) => {
          const support = supportFrom(executive, final);
          return (
            <li key={executive.id}>
              <Person executive={executive} scenarioId={scenarioId} />
              <span className={`executive-stance ${toneOf(support)}`}>
                <strong>{stanceFor(support)}</strong>
                <small>
                  {movement(support - supportFrom(executive, start))} since the start
                </small>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
