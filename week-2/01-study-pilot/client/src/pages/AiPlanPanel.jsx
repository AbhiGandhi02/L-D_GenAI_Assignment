import React, { useEffect, useState } from "react";
import { api } from "../services/api.js";

/**
 * Preview -> (edit) -> confirm. Preview and Regenerate never save; only Confirm writes a plan.
 * The preview is dropped whenever the selected goal changes or the goal list reloads with a new version.
 */
export default function AiPlanPanel({ goals, reload }) {
  const [goalId, setGoalId] = useState(""),
    [preview, setPreview] = useState(null),
    [draft, setDraft] = useState(""),
    [state, setState] = useState("idle"), // idle | generating | saving
    [error, setError] = useState(""),
    [saved, setSaved] = useState("");

  const goal = goals.find((g) => g._id === goalId);

  // Reset a stale preview when the goal changes or is edited elsewhere (its updatedAt moves).
  useEffect(() => {
    if (preview && (!goal || goal.updatedAt !== preview.goalVersion)) clearPreview();
  }, [goalId, goal?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  function clearPreview() {
    setPreview(null);
    setDraft("");
  }

  async function generate() {
    setState("generating");
    setError("");
    setSaved("");
    try {
      const data = await api("/plans/preview", "POST", { goalId });
      setPreview(data);
      setDraft(data.generatedPlan);
    } catch (e) {
      setError(e.message);
    } finally {
      setState("idle");
    }
  }

  async function confirm() {
    setState("saving");
    setError("");
    try {
      await api("/plans/confirm", "POST", {
        goalId: preview.goalId,
        goalVersion: preview.goalVersion,
        generatedPlan: draft,
        previewId: preview.previewId,
      });
      clearPreview();
      setSaved("Plan saved. It now appears in your plans below.");
      await reload();
    } catch (e) {
      if (e.status === 409) clearPreview();
      setError(e.status === 409 ? `${e.message} Click "Preview plan" again.` : e.message);
    } finally {
      setState("idle");
    }
  }

  const busy = state !== "idle";
  return (
    <section className="panel ai-panel">
      <h2>✨ Generate a plan with AI</h2>
      <p>Preview a day-wise plan for a saved goal. Nothing is saved until you confirm.</p>
      <label>
        Study goal
        <select value={goalId} disabled={busy} onChange={(e) => { setGoalId(e.target.value); setSaved(""); setError(""); }}>
          <option value="">Select a goal</option>
          {goals.map((g) => (
            <option key={g._id} value={g._id}>
              {g.subject} · due {g.deadline.slice(0, 10)} · {g.hoursPerDay} h/day
            </option>
          ))}
        </select>
      </label>
      <div className="actions">
        <button type="button" disabled={!goalId || busy} onClick={generate}>
          {state === "generating" ? "Generating…" : preview ? "Regenerate" : "Preview plan"}
        </button>
        {preview && (
          <button type="button" className="secondary" disabled={busy} onClick={clearPreview}>
            Discard preview
          </button>
        )}
      </div>
      {state === "generating" && <p role="status">Asking the AI planner. This can take a few seconds…</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {saved && <p role="status" className="ok">{saved}</p>}
      {preview && (
        <>
          <div className="ai-meta">
            <span className="tag">{preview.days} day(s), today and deadline included</span>
            <span className="tag">{preview.availableHours} h total budget</span>
            <span className="tag">Not saved yet</span>
          </div>
          {preview.warnings?.map((w) => <p key={w} className="warning">⚠ {w}</p>)}
          <label>
            Draft plan (you can edit it before saving)
            <textarea className="plan" value={draft} disabled={busy} onChange={(e) => setDraft(e.target.value)} />
          </label>
          <div className="actions">
            <button type="button" disabled={busy || !draft.trim()} onClick={confirm}>
              {state === "saving" ? "Saving…" : "Confirm and save plan"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
