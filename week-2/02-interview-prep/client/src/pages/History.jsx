import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import ProfilePicker from "./ProfilePicker.jsx";

export default function History({ profiles, profileId, setProfileId }) {
  const [reviews, setReviews] = useState([]),
    [sets, setSets] = useState([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");

  useEffect(() => {
    if (!profileId) return;
    let current = true;
    setLoading(true);
    setError("");
    Promise.all([api(`/profiles/${profileId}/reviews`), api(`/profiles/${profileId}/practice-sets`)])
      .then(([r, s]) => current && (setReviews(r), setSets(s)))
      .catch((e) => current && setError(e.message))
      .finally(() => current && setLoading(false));
    return () => { current = false; };
  }, [profileId]);

  return (
    <>
      <h1>Feedback history</h1>
      <section className="panel"><ProfilePicker profiles={profiles} profileId={profileId} setProfileId={setProfileId} /></section>
      {loading && <p role="status">Loading…</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <h2>Answer reviews ({reviews.length})</h2>
      <div className="cards">
        {reviews.map((r) => (
          <article key={r._id}>
            <span className="tag">{r.rubric}</span> <span className="muted">{new Date(r.createdAt).toLocaleString()}</span>
            <h2>{r.question}</h2>
            <p className="notes"><strong>Your answer:</strong> {r.answer}</p>
            <div className="feedback">{r.feedback}</div>
          </article>
        ))}
      </div>
      {!loading && !reviews.length && <p>No reviews for this profile yet.</p>}
      <h2>Question sets ({sets.length})</h2>
      <div className="cards">
        {sets.map((s) => (
          <article key={s._id}>
            <span className="muted">{new Date(s.createdAt).toLocaleString()} · {s.questionCount} questions</span>
            <p className="notes">{s.questionsText}</p>
          </article>
        ))}
      </div>
    </>
  );
}
