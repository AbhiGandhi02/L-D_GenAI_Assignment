import React, { useEffect, useState } from "react";
import { api } from "./api.js";

export default function SubmissionDetail({ submission, rubric, reload }) {
  const [reviews, setReviews] = useState([]),
    [edits, setEdits] = useState({}), // reviewId -> instructor's working text
    [pending, setPending] = useState(""),
    [error, setError] = useState("");

  async function loadReviews() {
    setReviews(await api(`/submissions/${submission._id}/reviews`));
  }
  useEffect(() => {
    loadReviews().catch((e) => setError(e.message));
  }, [submission._id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function act(label, fn) {
    setPending(label);
    setError("");
    try {
      await fn();
      await Promise.all([loadReviews(), reload()]);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }

  const hasApproved = reviews.some((r) => r.status === "approved");
  return (
    <div>
      <section className="panel">
        <span className={`tag ${submission.status}`}>{submission.status}</span>
        <h2>{submission.projectName}</h2>
        <p className="muted">Rubric: {submission.rubricId?.title}</p>
        {rubric && <ul>{rubric.criteria.map((c) => <li key={c.name}><strong>{c.name}:</strong> {c.description}</li>)}</ul>}
        <h3>Student summary</h3>
        <p className="notes">{submission.summary}</p>
        <h3>Code excerpt</h3>
        {submission.codeExcerpt ? <pre className="code">{submission.codeExcerpt}</pre> : <p className="muted">No code excerpt supplied.</p>}
        <div className="actions">
          <button disabled={!!pending} onClick={() => act("generate", () => api(`/submissions/${submission._id}/reviews`, "POST"))}>
            {pending === "generate" ? "Drafting…" : reviews.length ? "Generate another AI draft" : "Generate AI draft"}
          </button>
        </div>
        <p className="muted">AI drafts are suggestions based only on the text above. Nothing is released until you approve it.</p>
      </section>
      {error && <p role="alert" className="error">{error}</p>}
      {reviews.map((r) => (
        <section className="panel" key={r._id}>
          <span className={`tag ${r.status}`}>{r.status === "approved" ? "Approved and released" : "AI draft (not released)"}</span>{" "}
          <span className="muted">{new Date(r.createdAt).toLocaleString()}</span>
          {r.status === "approved" ? (
            <>
              <h3>Final feedback (instructor-approved)</h3>
              <div className="feedback">{r.finalFeedback}</div>
              <details><summary>Original AI draft</summary><div className="feedback">{r.draftFeedback}</div></details>
            </>
          ) : (
            <>
              <details open={!hasApproved}><summary>AI draft</summary><div className="feedback">{r.draftFeedback}</div></details>
              {!hasApproved && (
                <>
                  <label>
                    Final feedback (edit before approving)
                    <textarea style={{ minHeight: 220 }} value={edits[r._id] ?? r.draftFeedback} onChange={(e) => setEdits({ ...edits, [r._id]: e.target.value })} />
                  </label>
                  <button disabled={!!pending || !(edits[r._id] ?? r.draftFeedback).trim()} onClick={() => act("approve", () => api(`/reviews/${r._id}/approve`, "PATCH", { finalFeedback: edits[r._id] ?? r.draftFeedback }))}>
                    {pending === "approve" ? "Approving…" : "Approve and release"}
                  </button>
                </>
              )}
            </>
          )}
        </section>
      ))}
    </div>
  );
}
