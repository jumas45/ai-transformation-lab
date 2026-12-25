import { useEffect, useRef, useState } from "react";
import { METRIC_LABELS } from "./engine";
import type { Trajectory, TrajectoryPoint } from "./run-insights";
import type { MetricKey } from "./scenario";

const HEIGHT = 270;
const EDGE = { top: 34, bottom: 34, left: 34 };
const KEYS = Object.keys(METRIC_LABELS) as MetricKey[];

/** Draws at the real width, so chart text keeps its size on a phone. */
function useWidth(fallback: number) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

export function ReadinessChart({
  trajectory,
  goal,
  replay,
}: {
  trajectory: Trajectory;
  goal: number;
  /** The run with one decision changed, once the player has compared one. */
  replay?: Trajectory | null;
}) {
  const { ref, width } = useWidth(640);
  const { points, arrivals } = trajectory;
  const [active, setActive] = useState(points.length - 1);
  const alternate = replay?.points ?? [];
  // With two lines each end carries a name as well as a score.
  const MARGIN = { ...EDGE, right: alternate.length > 0 ? 100 : 40 };

  const scores = [...points, ...alternate].map((point) => point.score).concat(goal);
  const low = Math.max(0, Math.floor((Math.min(...scores) - 4) / 10) * 10);
  const high = Math.min(100, Math.ceil((Math.max(...scores) + 4) / 10) * 10);
  const x = (index: number) =>
    MARGIN.left + (index * (width - MARGIN.left - MARGIN.right)) / Math.max(1, points.length - 1);
  const y = (score: number) =>
    HEIGHT - MARGIN.bottom - ((score - low) / (high - low)) * (HEIGHT - MARGIN.top - MARGIN.bottom);
  const line = (list: TrajectoryPoint[]) =>
    list.map((point, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(point.score).toFixed(1)}`).join("");
  const ticks = Array.from({ length: (high - low) / 10 + 1 }, (_, i) => low + i * 10);
  const band = (width - MARGIN.left - MARGIN.right) / Math.max(1, points.length - 1);
  const stagesHit = [...new Set(arrivals.map((arrival) => arrival.stage))];

  const end = points[points.length - 1];
  const altEnd = alternate[alternate.length - 1];
  // Two end labels need a line of text between them.
  const apart = altEnd ? y(altEnd.score) - y(end.score) : 0;
  const push = altEnd && Math.abs(apart) < 30 ? (30 - Math.abs(apart)) / 2 : 0;
  const down = apart >= 0 ? 1 : -1;

  const shown = points[active];
  const before = points[active - 1];
  const altShown = alternate[active];

  return (
    <section aria-label="Readiness by stage" className="readiness-chart" id="readiness-chart" role="region">
      <div className="section-heading compact">
        <span>Your run</span>
        <h2>How readiness moved</h2>
      </div>
      <div className="readiness-plot" ref={ref}>
        <svg height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} width="100%">
          {ticks.map((tick) => (
            <g key={tick}>
              <line className="chart-grid" x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} />
              <text className="chart-tick" textAnchor="end" x={MARGIN.left - 8} y={y(tick) + 4}>{tick}</text>
            </g>
          ))}
          <line className="chart-goal" x1={MARGIN.left} x2={width - MARGIN.right} y1={y(goal)} y2={y(goal)} />
          <text className="chart-goal-label" x={MARGIN.left + 4} y={y(goal) - 6}>{`Goal ${goal}`}</text>
          <line className="chart-cursor" x1={x(active)} x2={x(active)} y1={MARGIN.top - 8} y2={HEIGHT - MARGIN.bottom} />
          {alternate.length > 0 ? <path className="chart-line replay" d={line(alternate)} /> : null}
          <path className="chart-line" d={line(points)} />
          {alternate.map((point, i) => (
            <circle className="chart-dot replay" cx={x(i)} cy={y(point.score)} key={point.label} r={4} />
          ))}
          {points.map((point, i) => (
            <circle className="chart-dot" cx={x(i)} cy={y(point.score)} key={point.label} r={i === active ? 6 : 4.5} />
          ))}
          <text className="chart-end" x={x(points.length - 1) + 11} y={y(end.score) + 4 - push * down}>
            {altEnd ? "Your run " : ""}{end.score}
          </text>
          {altEnd ? (
            <text className="chart-end" x={x(points.length - 1) + 11} y={y(altEnd.score) + 4 + push * down}>
              Replay {altEnd.score}
            </text>
          ) : null}
          {stagesHit.map((stage, i) => (
            <g key={stage}>
              <circle className="chart-marker" cx={x(stage)} cy={14} r={9} />
              <text className="chart-marker-text" textAnchor="middle" x={x(stage)} y={18}>{i + 1}</text>
            </g>
          ))}
          {points.map((point, i) => (
            <g key={point.label}>
              <text className="chart-tick" textAnchor="middle" x={x(i)} y={HEIGHT - 10}>
                {i === 0 ? "Start" : width < 420 ? i : point.label}
              </text>
              <rect
                aria-label={`${point.label}: readiness ${point.score}`}
                className="chart-hit"
                height={HEIGHT}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                onPointerEnter={() => setActive(i)}
                role="button"
                tabIndex={0}
                width={band}
                x={x(i) - band / 2}
                y={0}
              />
            </g>
          ))}
        </svg>
      </div>
      {altEnd ? (
        <p className="chart-legend">
          <span><i className="swatch" /> Your run</span>
          <span><i className="swatch replay" /> Replay</span>
        </p>
      ) : null}
      <p className="chart-readout" role="status">
        <strong>
          {shown.label}: {shown.score}
          {before ? ` (${signed(shown.score - before.score)})` : ""}
        </strong>{" "}
        {shown.choice ? `You chose “${shown.choice}”.` : "Where the organization stood before your first decision."}
        {altShown && altShown.score !== shown.score ? ` The replay stood at ${altShown.score}.` : ""}
      </p>
      {stagesHit.length > 0 ? (
        <>
          <h3>Earlier choices that landed later</h3>
          <ol aria-label="Earlier choices that landed later" className="chart-arrivals">
            {stagesHit.map((stage) => (
              <li key={stage}>
                <strong>Stage {stage}.</strong>{" "}
                {arrivals
                  .filter((arrival) => arrival.stage === stage)
                  .map((arrival) => (
                    <span key={`${arrival.cause}-${arrival.label}`}>
                      “{arrival.cause}”: {arrival.label.replace(/\.$/, "")}.
                    </span>
                  ))}
              </li>
            ))}
          </ol>
        </>
      ) : null}
      <details className="chart-table">
        <summary>Show the numbers as a table</summary>
        <div>
          <table>
            <thead>
              <tr>
                <th scope="col">Stage</th>
                <th scope="col">Readiness</th>
                {KEYS.map((key) => <th key={key} scope="col">{METRIC_LABELS[key]}</th>)}
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.label}>
                  <th scope="row">{point.label}</th>
                  <td>{point.score}</td>
                  {KEYS.map((key) => <td key={key}>{point.metrics[key]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

/** One dimension over the run, on the same 0 to 100 scale as its neighbors. */
export function Sparkline({
  values,
  replay,
}: {
  values: number[];
  replay?: number[];
}) {
  const path = (list: number[]) =>
    list
      .map((value, i) => `${i ? "L" : "M"}${(4 + (i * 112) / Math.max(1, list.length - 1)).toFixed(1)} ${(42 - value * 0.38).toFixed(1)}`)
      .join("");
  return (
    <svg aria-hidden="true" className="sparkline" preserveAspectRatio="none" viewBox="0 0 120 46">
      <line className="chart-grid" x1={4} x2={116} y1={23} y2={23} />
      {replay ? <path className="chart-line replay" d={path(replay)} /> : null}
      <path className="chart-line" d={path(values)} />
    </svg>
  );
}
