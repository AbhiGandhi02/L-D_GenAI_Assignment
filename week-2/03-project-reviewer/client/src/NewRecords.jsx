import React, { useState } from "react";
import { api } from "./api.js";

const DEFAULT_CRITERIA = `Functionality: Required endpoints exist and behave as specified.
Validation: Invalid input gets HTTP 400 with a clear message.
Error handling: Failures return controlled 5xx responses without leaking internals.
Code organization: Routes, controllers and models are separated.`;

/** Forms for a new rubric ("Name: description" per line) and a new synthetic submission. */
export default function NewRecords({ rubrics, reload }) {
  const [rubric, setRubric] = useState({ title: "", assignmentInstructions: "", criteria: DEFAULT_CRITERIA }),
    [sub, setSub] = useState({ rubricId: "", projectName: "", summary: "", codeExcerpt: "" }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");

  async function save(path, body, reset) {
    setBusy(true);
    setError("");
    try {
      await api(path, "POST", body);
      reset();
      await reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const criteria = rubric.criteria.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const at = line.indexOf(":");
    return at < 0 ? { name: line, description: "" } : { name: line.slice(0, at).trim(), description: line.slice(at + 1).trim() };
  });

  return (
    <>
      {error && <p role="alert" className="error">{error}</p>}
      <section className="panel">
        <h2>New submission</h2>
        <form onSubmit={(e) => { e.preventDefault(); save("/submissions", sub, () => setSub({ rubricId: sub.rubricId, projectName: "", summary: "", codeExcerpt: "" })); }}>
          <label>Rubric<select required value={sub.rubricId} onChange={(e) => setSub({ ...sub, rubricId: e.target.value })}><option value="">Select a rubric</option>{rubrics.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}</select></label>
          <label>Project name<input required value={sub.projectName} onChange={(e) => setSub({ ...sub, projectName: e.target.value })} /></label>
          <label>Summary<textarea required value={sub.summary} onChange={(e) => setSub({ ...sub, summary: e.target.value })} /></label>
          <label>Code excerpt (optional)<textarea value={sub.codeExcerpt} onChange={(e) => setSub({ ...sub, codeExcerpt: e.target.value })} /></label>
          <button disabled={busy}>Save submission</button>
        </form>
      </section>
      <section className="panel">
        <h2>New rubric</h2>
        <form onSubmit={(e) => { e.preventDefault(); save("/rubrics", { title: rubric.title, assignmentInstructions: rubric.assignmentInstructions, criteria }, () => setRubric({ title: "", assignmentInstructions: "", criteria: DEFAULT_CRITERIA })); }}>
          <label>Title<input required value={rubric.title} onChange={(e) => setRubric({ ...rubric, title: e.target.value })} /></label>
          <label>Assignment instructions<textarea required value={rubric.assignmentInstructions} onChange={(e) => setRubric({ ...rubric, assignmentInstructions: e.target.value })} /></label>
          <label>Criteria (one per line, "Name: description")<textarea required value={rubric.criteria} onChange={(e) => setRubric({ ...rubric, criteria: e.target.value })} /></label>
          <button disabled={busy}>Save rubric</button>
        </form>
      </section>
    </>
  );
}
