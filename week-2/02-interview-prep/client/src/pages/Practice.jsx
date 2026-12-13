import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import ProfilePicker from "./ProfilePicker.jsx";

export default function Practice({ profiles, profileId, setProfileId }) {
  const [count, setCount] = useState(5),
    [set, setSet] = useState(null),
    [question, setQuestion] = useState(""),
    [answer, setAnswer] = useState(""),
    [rubric, setRubric] = useState("conceptual"),
    [review, setReview] = useState(null),
    [pending, setPending] = useState(""), // "" | "generate" | "review"
    [error, setError] = useState("");

  // Questions and feedback belong to one profile: clear them when the profile changes.
  useEffect(() => {
    setSet(null);
    setReview(null);
    setQuestion("");
    setAnswer("");
    setError("");
  }, [profileId]);

  async function generate() {
    setPending("generate");
    setError("");
    try {
      setSet(await api("/practice/generate", "POST", { profileId, questionCount: Number(count) }));
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }

  async function submit(e) {
    e.preventDefault();
    setPending("review");
    setError("");
    setReview(null);
    try {
      setReview(await api("/practice/review", "POST", { profileId, question, answer, rubric }));
    } catch (e) {
      setError(e.message);
    } finally {
      setPending("");
    }
  }

  const busy = !!pending;
  return (
    <>
      <h1>Practice</h1>
      <section className="panel">
        <ProfilePicker profiles={profiles} profileId={profileId} setProfileId={setProfileId} disabled={busy} />
        <div className="formgrid">
          <label>
            Number of questions (1–10)
            <input type="number" min="1" max="10" value={count} onChange={(e) => setCount(e.target.value)} />
          </label>
        </div>
        <button disabled={!profileId || busy} onClick={generate}>{pending === "generate" ? "Generating…" : "Generate question set"}</button>
      </section>

      {error && <p role="alert" className="error">{error}</p>}

      {set && (
        <section className="panel">
          <h2>Question set</h2>
          <p className="muted">Saved {new Date(set.createdAt).toLocaleString()}</p>
          <ol className="questions">
            {set.questions.map((q, i) => (
              <li key={i}>
                <span>{i + 1}. {q}</span>
                <button className="secondary" disabled={busy} onClick={() => { setQuestion(q); setReview(null); }}>Answer this</button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="panel">
        <h2>Answer a question</h2>
        <form onSubmit={submit}>
          <label>Question<input required value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Explain closures" /></label>
          <label>Your answer<textarea required value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
          <label>
            Rubric
            <select value={rubric} onChange={(e) => setRubric(e.target.value)}>
              <option value="conceptual">Conceptual interview</option>
              <option value="coding">Coding interview</option>
            </select>
          </label>
          <button disabled={!profileId || busy || !question.trim() || !answer.trim()}>{pending === "review" ? "Evaluating…" : "Get feedback"}</button>
        </form>
        {review && (
          <>
            <h2>Feedback (saved)</h2>
            <div className="feedback">{review.feedback}</div>
          </>
        )}
      </section>
    </>
  );
}
