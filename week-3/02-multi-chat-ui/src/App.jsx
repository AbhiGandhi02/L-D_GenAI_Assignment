import React, { useState } from "react";
import { sendChat, clearServerHistory } from "./api.js";
import { addChat, addReply, addUserMessage, emptyState, markFailed, removeChat, selectChat } from "./chatState.js";

export default function App() {
  // Lazy initializer: the first chat's UUID is created once, not on every render or request.
  const [state, setState] = useState(() => addChat(emptyState(), crypto.randomUUID()));
  const [prompt, setPrompt] = useState("");
  const [pendingId, setPendingId] = useState(null); // conversation waiting for a reply

  const active = state.chats[state.activeId];
  const pending = pendingId !== null;

  async function send(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || pending) return;
    const originId = state.activeId; // captured before awaiting: the reply always goes back here
    const key = crypto.randomUUID();
    setPrompt("");
    setPendingId(originId);
    setState((s) => addUserMessage(s, originId, key, text));
    try {
      const reply = await sendChat(originId, text);
      setState((s) => addReply(s, originId, key, reply));
    } catch (err) {
      setState((s) => markFailed(s, originId, key, err.message));
      setPrompt((current) => current || text); // offer the text again for a retry
    } finally {
      setPendingId(null);
    }
  }

  async function deleteChat(id) {
    if (pending) return;
    try {
      await clearServerHistory(id); // same ID the chat used, so only this chat's server memory goes
    } catch (err) {
      setState((s) => markFailed(s, id, null, err.message));
      return;
    }
    setState((s) => removeChat(s, id, crypto.randomUUID()));
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">Code<span>Buddy</span></div>
        <button className="new" disabled={pending} onClick={() => setState((s) => addChat(s, crypto.randomUUID()))}>+ New Chat</button>
        <nav aria-label="Chats">
          {state.order.map((id) => (
            <button key={id} className={id === state.activeId ? "active" : ""} disabled={pending && id !== state.activeId} onClick={() => setState((s) => selectChat(s, id))} title={id}>
              {state.chats[id].title}
              {id === pendingId && " …"}
            </button>
          ))}
        </nav>
        <footer>Chats live in this tab only. Refreshing the page clears this list.</footer>
      </aside>
      <main>
        <header>
          <h1>{active.title}</h1>
          <code title="Sent with every request in this chat">conversationId: {active.id}</code>
          <button className="secondary" disabled={pending} onClick={() => deleteChat(active.id)}>Delete chat</button>
        </header>
        <section className="messages" aria-live="polite">
          {!active.messages.length && <p className="muted">New conversation. Ask a coding question to start.</p>}
          {active.messages.map((m) => (
            <div key={m.key} className={`bubble ${m.role} ${m.status}`}>
              <strong>{m.role === "user" ? "You" : "Tutor"}</strong>
              <p>{m.text}</p>
              {m.status === "failed" && <small>Not answered: the request failed.</small>}
            </div>
          ))}
          {pendingId === active.id && <p role="status" className="muted">Tutor is thinking…</p>}
        </section>
        {active.error && <p role="alert" className="error">{active.error}</p>}
        <form onSubmit={send}>
          <textarea value={prompt} placeholder="Ask CodeBuddy…" onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) send(e); }} />
          <button disabled={pending || !prompt.trim()}>{pending ? "Waiting…" : "Send"}</button>
        </form>
      </main>
    </div>
  );
}
