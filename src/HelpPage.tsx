const metrics = [
  ["Value outlook", "Expected measurable business benefit.", "Higher is better."],
  ["Delivery momentum", "Ability to move from intent to useful outcomes.", "Higher is better."],
  ["Workforce trust", "Employee confidence, participation, and adoption.", "Higher is better."],
  ["Risk exposure", "Security, compliance, operational, vendor, and model risk.", "Lower is better."],
  ["Governance maturity", "Decision rights, policy, accountability, and oversight.", "Higher is better."],
  ["Technical resilience", "Reliability, scalability, observability, and recovery.", "Higher is better."],
  ["Leadership alignment", "Shared priorities, commitments, and executive support.", "Higher is better."],
  ["Transformation debt", "Shortcuts and unresolved dependencies carried forward.", "Lower is better."],
];

const flowSteps = [
  ["Seed", "A run receives a random seed."],
  ["Question selection", "The seed selects one question from each stage pool."],
  ["Your decision", "You review evidence, select a choice, and explain your rationale."],
  ["Immediate effects", "Metrics and budget update straight away."],
  ["Delayed effects", "Scheduled consequences apply in later stages."],
  ["Final report", "Results are compared with all configured goals."],
];

const scoringRules = [
  [
    "Direction",
    "Value, momentum, workforce trust, governance, resilience, and alignment count as their score. Risk exposure and transformation debt are inverted first (100 − value), so lower values improve the score.",
  ],
  [
    "Weighting",
    "The default is 12.5% per metric, giving all eight equal influence. Custom weights apply only to that scenario and must total 100%.",
  ],
  [
    "Rounding",
    "A choice effect is multiplied by the configured consequence severity and rounded to the nearest whole point.",
  ],
  ["Range", "Every metric and the final score are clamped to 0–100."],
  [
    "Customizing",
    "Clone an existing scenario playbook in the Scenario Designer to customize each metric weight. Built-in playbooks stay unchanged so their results remain comparable.",
  ],
];

const buildingBlocks = [
  ["Evidence", "The facts available at decision time."],
  ["Dates", "On some questions. The evidence says who chose the date, and you can ask to move it."],
  ["Choices", "Distinct, credible executive tradeoffs."],
  ["Immediate effects", "Near-term consequences."],
  ["Delayed effects", "Consequences that appear later."],
  ["Tags and mappings", "Framework links that support coaching and reporting."],
  ["Practical actions", "Workplace follow-up that translates the lesson."],
];

const pitfalls = [
  "A universally correct answer.",
  "Duplicate or near-identical choices.",
  "Consequences unrelated to the evidence and stated tension.",
];

const successConditions = [
  ["Overall score", "at or above its minimum"],
  ["Risk exposure and transformation debt", "at or below their limits"],
  ["Workforce trust", "at or above its floor"],
];

export default function HelpPage({
  backLabel = "Back to Start New",
  onBack,
}: {
  backLabel?: string;
  onBack: () => void;
}) {
  return (
    <main className="help-shell">
      <header className="help-header">
        <div>
          <p className="eyebrow">Transparent by design</p>
          <h1>How the simulation works</h1>
          <p>
            A practical guide to the rules, calculations, and authoring model
            behind every run.
          </p>
        </div>
        <div className="designer-header-actions">
          <button className="secondary-button" onClick={onBack} type="button">
            {backLabel}
          </button>
        </div>
      </header>

      <section className="help-card">
        <p className="eyebrow">The flow</p>
        <h2>One decision from each ordered stage</h2>
        <ol className="help-steps" aria-label="How a run progresses">
          {flowSteps.map(([term, detail]) => (
            <li key={term}>
              <strong>{term}</strong>
              <span>{detail}</span>
            </li>
          ))}
        </ol>
        <p className="help-note">
          The seed and selected question IDs are saved, so resume, history, and
          controlled comparisons always use the exact same question set.
        </p>
      </section>

      <section className="help-card">
        <p className="eyebrow">Scoring</p>
        <h2>How the overall score is calculated</h2>
        <div className="formula-box">
          <strong>Overall score</strong>
          <span>
            Sum of (each metric score × its weight), then divided by the total
            weight. Risk and debt are inverted first.
          </span>
        </div>
        <ul className="help-bullets" aria-label="Scoring rules">
          {scoringRules.map(([term, detail]) => (
            <li key={term}>
              <strong>{term}</strong>
              <span>{detail}</span>
            </li>
          ))}
        </ul>
        <div className="worked-example">
          <div className="worked-example__header">
            <p className="eyebrow">From values to score</p>
            <h3>Worked scoring example</h3>
          </div>
          <div className="worked-example__metrics" aria-label="Sample metric values">
            <span>Value 80</span>
            <span>Momentum 70</span>
            <span>Trust 60</span>
            <span>Governance 75</span>
            <span>Resilience 65</span>
            <span>Alignment 70</span>
            <span>Risk 40</span>
            <span>Debt 20</span>
          </div>
          <ol className="worked-example__steps">
            <li>
              <strong>Invert the lower-is-better metrics</strong>
              <span>Inverted risk = 100 - 40 = 60; debt = 100 - 20 = 80</span>
            </li>
            <li>
              <strong>List the eight metric scores</strong>
              <span>80, 70, 60, 75, 65, 70, 60, 80</span>
            </li>
            <li>
              <strong>Apply each metric's weight</strong>
              <span>
                With the default 12.5% each: (80 + 70 + 60 + 75 + 65 + 70 + 60 +
                80) × 12.5% = 70
              </span>
            </li>
          </ol>
          <div className="worked-example__result">
            <strong>Overall score = 70</strong>
          </div>
          <p>
            This score is then evaluated with the separate workforce, risk, and
            debt goals. A score of 70 does not guarantee success if one of those
            guardrails is missed.
          </p>
        </div>
      </section>

      <section className="help-card">
        <p className="eyebrow">Measurement model</p>
        <h2>Why these eight criteria exist</h2>
        <div className="help-metric-grid">
          {metrics.map(([name, meaning, direction]) => (
            <article key={name}>
              <h3>{name}</h3>
              <p>{meaning}</p>
              <strong>{direction}</strong>
            </article>
          ))}
        </div>
        <p className="help-note">
          Together they prevent a one-dimensional definition of success. Fast
          delivery without trust, controls, resilience, or manageable debt is
          intentionally visible as an unbalanced transformation.
        </p>
      </section>

      <section className="help-card">
        <p className="eyebrow">Authoring</p>
        <h2>Designing stages and questions</h2>
        <p>
          Stages define the ordered executive journey. Each stage owns a pool of
          interchangeable questions, and one question is selected per run.
          Questions do not branch in the MVP, which keeps authoring,
          explanation, and replay reliable.
        </p>
        <h3 className="help-subhead">What every question is made of</h3>
        <ul className="help-bullets" aria-label="Question building blocks">
          {buildingBlocks.map(([term, detail]) => (
            <li key={term}>
              <strong>{term}</strong>
              <span>{detail}</span>
            </li>
          ))}
        </ul>
        <h3 className="help-subhead">What to avoid</h3>
        <p>
          Choice effects should be balanced across positive and negative
          dimensions. Steer clear of:
        </p>
        <ul className="help-bullets help-bullets--plain" aria-label="Pitfalls to avoid">
          {pitfalls.map((pitfall) => (
            <li key={pitfall}>
              <span>{pitfall}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="help-card">
        <p className="eyebrow">Goals and comparisons</p>
        <h2>Thresholds, goal attainment, and alternate paths</h2>
        <h3 className="help-subhead">A run succeeds when all three hold</h3>
        <ul className="help-bullets" aria-label="Success conditions">
          {successConditions.map(([term, detail]) => (
            <li key={term}>
              <strong>{term}</strong>
              <span>{detail}</span>
            </li>
          ))}
        </ul>
        <p className="help-note">
          Scenario recommendations help authors set credible ranges. Values
          outside those ranges produce warnings rather than blocking deliberate
          customization.
        </p>
        <h3 className="help-subhead">Controlled comparisons</h3>
        <p>
          A controlled comparison replaces one completed choice while holding
          the seed, questions, configuration, and all other decisions constant.
          It shows the effect of that <strong>one</strong> change; it does not
          predict a different branching future.
        </p>
      </section>

      <section className="help-card">
        <p className="eyebrow">Shared plays and AI reviews</p>
        <h2>What to trust in an imported play</h2>
        <p>
          A play file carries the whole scenario it was played against — every
          question, option, and consequence — plus any AI reviews kept with it.
          All of that was written on someone else&apos;s device, so treat an
          imported play as material to read, not as a verified record. A review
          that arrived in a file is labelled as imported wherever it is shown.
        </p>
        <h3 className="help-subhead">Reviews are advisory</h3>
        <p>
          The review prompt packages a run for Claude, ChatGPT, or Gemini, and
          what comes back is one assistant&apos;s opinion — not a verified
          finding and not this app&apos;s scoring. The scorecard and the eight
          metrics are calculated here and are the only numbers this app stands
          behind.
        </p>
        <p className="help-note">
          Scenario text and review text can come from other people, so the
          generated prompt marks that content as untrusted before you paste it
          anywhere. Read what you paste, especially into an assistant that can
          reach your files.
        </p>
      </section>
    </main>
  );
}
