import { useMemo, useState } from "react";
import MarkdownView from "./MarkdownView";
import {
  AI_REVIEW_SOURCES,
  appendAiReview,
  buildAiReviewPrompt,
  createAiReviewRecord,
  removeAiReview,
  validateAiReviewDraft,
  type AiReviewRecord,
} from "./ai-review";
import type {
  CounterfactualResult,
  ExecutiveReport,
  SimulationState,
} from "./engine";
import type { PlayableScenario } from "./scenario";

function newReviewId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `review-${globalThis.crypto.randomUUID()}`;
  }
  return `review-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatSavedAt(savedAt: string): string {
  const parsed = new Date(savedAt);
  if (Number.isNaN(parsed.getTime())) return savedAt;
  return parsed.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AiReviewPanel({
  state,
  scenario,
  report,
  counterfactual,
  reviews,
  onReviewsChange,
}: {
  state: SimulationState;
  scenario: PlayableScenario;
  report: ExecutiveReport;
  counterfactual: CounterfactualResult | null;
  reviews: AiReviewRecord[];
  onReviewsChange: (reviews: AiReviewRecord[]) => void;
}) {
  const [source, setSource] = useState<string>(AI_REVIEW_SOURCES[0]);
  const [response, setResponse] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [copiedReviewId, setCopiedReviewId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const prompt = useMemo(
    () =>
      buildAiReviewPrompt({
        state,
        scenario,
        report,
        counterfactuals: counterfactual ? [counterfactual] : [],
      }),
    [counterfactual, report, scenario, state],
  );

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function copyReview(review: AiReviewRecord) {
    try {
      await navigator.clipboard.writeText(review.response);
      setCopiedReviewId(review.id);
    } catch {
      setCopiedReviewId(null);
    }
  }

  function saveReview() {
    const draft = { source, response };
    const draftErrors = validateAiReviewDraft(draft);
    setErrors(draftErrors);
    if (draftErrors.length > 0) return;

    onReviewsChange(
      appendAiReview(
        reviews,
        createAiReviewRecord(draft, {
          id: newReviewId(),
          savedAt: new Date().toISOString(),
        }),
      ),
    );
    setResponse("");
  }

  return (
    <div className="ai-review-panel">
      <section className="ai-review-step">
        <div className="section-heading compact">
          <span>Step 1</span>
          <h2>Copy the review prompt</h2>
        </div>
        <p className="ai-review-help">
          The prompt below packages this entire run for Claude, ChatGPT, or
          Gemini so it can give you a deeper read than the scorecard can. Paste
          it into the assistant, then bring its answer back to Step 2.
        </p>
        <ul className="ai-review-includes">
          <li>Every question you faced, with its briefing and evidence.</li>
          <li>
            All {state.decisions.length} of your choices and the rationale you
            wrote for each one.
          </li>
          <li>
            The scoring data the simulation kept hidden — what each option you
            did <em>not</em> pick would have done to the eight dimensions.
          </li>
          <li>
            Your final scorecard and targets, without the app&apos;s own
            commentary, so the analysis is independent.
          </li>
        </ul>
        <div className="ai-review-prompt-actions">
          <button
            className="primary-button"
            onClick={() => void copyPrompt()}
            type="button"
          >
            {copied ? "Copied" : "Copy Prompt"}
          </button>
          <small>
            {prompt.length.toLocaleString()} characters · nothing leaves this
            device until you paste it somewhere.
          </small>
        </div>
        <details className="ai-review-prompt-preview">
          <summary>Preview the full prompt</summary>
          <textarea aria-label="Review prompt" readOnly rows={16} value={prompt} />
        </details>
      </section>

      <section className="ai-review-step">
        <div className="section-heading compact">
          <span>Step 2</span>
          <h2>Save the assistant&apos;s answer</h2>
        </div>
        <p className="ai-review-help">
          Paste the response to keep it with this run. It is stored on this
          device exactly as written, alongside the run in Previous Plays.
        </p>
        <label className="ai-review-field" htmlFor="ai-review-source">
          <span>Which assistant produced this review?</span>
          <select
            id="ai-review-source"
            onChange={(event) => setSource(event.target.value)}
            value={source}
          >
            {AI_REVIEW_SOURCES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="ai-review-field" htmlFor="ai-review-response">
          <span>Assistant response</span>
          <textarea
            id="ai-review-response"
            onChange={(event) => setResponse(event.target.value)}
            placeholder="Paste the full response here"
            rows={12}
            value={response}
          />
        </label>
        {errors.length > 0 ? (
          <div className="validation-summary">
            <ul>
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <button
          className="primary-button"
          disabled={response.trim().length === 0}
          onClick={saveReview}
          type="button"
        >
          Save Review
        </button>
      </section>

      {reviews.length > 0 ? (
        <section
          aria-label="Saved AI reviews"
          className="ai-review-saved"
          role="region"
        >
          <div className="section-heading compact">
            <span>Kept with this run</span>
            <h2>
              {reviews.length} saved{" "}
              {reviews.length === 1 ? "review" : "reviews"}
            </h2>
          </div>
          {reviews.map((review) => (
            <article className="saved-review" key={review.id}>
              <header>
                <div>
                  <strong>{review.source}</strong>
                  <small>{formatSavedAt(review.savedAt)}</small>
                  {review.imported ? (
                    // Advice that arrived in someone else's file reads exactly
                    // like advice you watched an assistant write, so say which
                    // one this is.
                    <small className="review-provenance">
                      From an imported play — this device did not produce it.
                    </small>
                  ) : null}
                </div>
                {pendingDeleteId === review.id ? (
                  <div className="saved-review-confirm">
                    <button
                      className="secondary-button"
                      onClick={() => setPendingDeleteId(null)}
                      type="button"
                    >
                      Cancel
                    </button>
                    <button
                      className="danger-button"
                      onClick={() => {
                        onReviewsChange(removeAiReview(reviews, review.id));
                        setPendingDeleteId(null);
                      }}
                      type="button"
                    >
                      Confirm Delete
                    </button>
                  </div>
                ) : (
                  <div className="saved-review-actions">
                    <button
                      aria-label={`${
                        copiedReviewId === review.id ? "Copied" : "Copy"
                      } ${review.source} review from ${formatSavedAt(
                        review.savedAt,
                      )}`}
                      className="secondary-button"
                      onClick={() => void copyReview(review)}
                      type="button"
                    >
                      {copiedReviewId === review.id ? "Copied" : "Copy"}
                    </button>
                    <button
                      aria-label={`Delete ${review.source} review from ${formatSavedAt(
                        review.savedAt,
                      )}`}
                      className="secondary-button"
                      onClick={() => setPendingDeleteId(review.id)}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </header>
              <MarkdownView
                className="saved-review-body"
                source={review.response}
              />
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}
