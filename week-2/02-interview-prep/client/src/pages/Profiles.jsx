import React, { useState } from "react";
import { api } from "../api.js";

const empty = { role: "", experienceLevel: "Intermediate", topics: "" };

export default function Profiles({ profiles, reload }) {
  const [form, setForm] = useState(empty),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/profiles", "POST", { ...form, topics: form.topics.split(",").map((t) => t.trim()).filter(Boolean) });
      setForm(empty);
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Interview profiles</h1>
      <section className="panel">
        <h2>New profile</h2>
        <form onSubmit={submit}>
          <div className="formgrid">
            <label>Role<input required value={form.role} onChange={(e) => set("role", e.target.value)} placeholder="Frontend Developer" /></label>
            <label>
              Experience level
              <select value={form.experienceLevel} onChange={(e) => set("experienceLevel", e.target.value)}>
                {["Beginner", "Intermediate", "Advanced"].map((x) => <option key={x}>{x}</option>)}
              </select>
            </label>
            <label>Topics (comma separated)<input required value={form.topics} onChange={(e) => set("topics", e.target.value)} placeholder="JavaScript, React, Browser APIs" /></label>
          </div>
          {error && <p role="alert" className="error">{error}</p>}
          <button disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
        </form>
      </section>
      <div className="cards">
        {profiles.map((p) => (
          <article key={p._id}>
            <span className="tag">{p.experienceLevel}</span>
            <h2>{p.role}</h2>
            <p>{p.topics.join(", ")}</p>
          </article>
        ))}
      </div>
      {!profiles.length && <p>No profiles yet.</p>}
    </>
  );
}
