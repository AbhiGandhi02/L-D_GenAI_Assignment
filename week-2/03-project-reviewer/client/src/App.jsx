import React, { useEffect, useState } from "react";
import { api } from "./api.js";
import NewRecords from "./NewRecords.jsx";
import SubmissionDetail from "./SubmissionDetail.jsx";

export default function App() {
  const [rubrics, setRubrics] = useState([]),
    [submissions, setSubmissions] = useState([]),
    [selectedId, setSelectedId] = useState(""),
    [error, setError] = useState("");

  async function load() {
    const [r, s] = await Promise.all([api("/rubrics"), api("/submissions")]);
    setRubrics(r);
    setSubmissions(s);
    setSelectedId((id) => (s.some((x) => x._id === id) ? id : s[0]?._id || ""));
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  const selected = submissions.find((s) => s._id === selectedId);
  return (
    <div className="layout">
      <aside>
        <div className="brand">Review <span>Desk</span></div>
        <small>INSTRUCTOR DASHBOARD</small>
        <footer>Week 2 · Assignment 03 · synthetic data only</footer>
      </aside>
      <main>
        <h1>Project submission reviews</h1>
        {error && <div role="alert" className="error">{error}</div>}
        <div className="dash">
          <div>
            <section className="panel sublist">
              <h2>Submissions</h2>
              {submissions.map((s) => (
                <button key={s._id} className={s._id === selectedId ? "active" : ""} onClick={() => setSelectedId(s._id)}>
                  {s.projectName} <span className={`tag ${s.status}`}>{s.status}</span>
                </button>
              ))}
              {!submissions.length && <p>No submissions yet.</p>}
            </section>
            <NewRecords rubrics={rubrics} reload={load} />
          </div>
          {selected ? <SubmissionDetail key={selected._id} submission={selected} rubric={rubrics.find((r) => r._id === selected.rubricId?._id)} reload={load} /> : <p>Select a submission.</p>}
        </div>
      </main>
    </div>
  );
}
