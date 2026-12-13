import React, { useEffect, useState } from "react";
import { getMessages, listConversations, sendChat } from "./api.js";
import { addChat, addReply, addUserMessage, emptyState, markFailed, mergeServerChats, selectChat, setLoadedMessages } from "./chatState.js";

export default function App() {
  const [state, setState] = useState(() => addChat(emptyState(), crypto.randomUUID()));
  const [prompt, setPrompt] = useState("");
  const [pendingId, setPendingId] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  const [listError, setListError] = useState("");

  // Bonus: show conversations stored in MongoDB, so they survive a page refresh and a server restart.
  useEffect(() => {
    listConversations()
      .then((list) => setState((s) => mergeServerChats(s, list)))
      .catch((e) => setListError(`Could not load saved chats: ${e.message}`));
  }, []);

  const active = state.chats[state.activeId];
  const busy = pendingId !== null || loadingId !== null;

  async function open(id) {
    setState((s) => selectChat(s, id));
    const chat = state.chats[id];
    if (!chat.saved || chat.loaded) return;
    setLoadingId(id);
    try {
      const { messages } = await getMessages(id);
      setState((s) => setLoadedMessages(s, id, messages));
    } catch (e) {
      setState((s) => markFailed(s, id, null, e.message));
    } finally {
      setLoadingId(null);
    }
  }

  async function send(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || busy) return;
    const originId = state.activeId;
    const key = crypto.randomUUID();
    setPrompt("");
    setPendingId(originId);
    setState((s) => addUserMessage(s, originId, key, text));
    try {
      const reply = await sendChat(originId, text);
      setState((s) => addReply(s, originId, key, reply));
    } catch (err) {
      setState((s) => markFailed(s, originId, key, err.message));
      setPrompt((current) => current || text);
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="layout">
      <aside>
        <div className="brand">Code<span>Buddy</span></div>
        <button className="new" disabled={busy} onClick={() => setState((s) => addChat(s, crypto.randomUUID()))}>+ New Chat</button>
        {listError && <p className="error">{listError}</p>}
        <nav aria-label="Chats">
          {state.order.map((id) => (
            <button key={id} className={id === state.activeId ? "active" : ""} disabled={busy && id !== state.activeId} onClick={() => open(id)} title={id}>
              {state.chats[id].title}
              {id === pendingId && " …"}
            </button>
          ))}
        </nav>
        <footer>Saved in MongoDB. Anyone who knows a conversation ID can read it: IDs are not ownership.</footer>
      </aside>
      <main>
        <header>
          <h1>{active.title}</h1>
          <code>conversationId: {active.id}</code>
        </header>
        <section className="messages" aria-live="polite">
          {loadingId === active.id && <p role="status" className="muted">Loading saved messages…</p>}
          {!active.messages.length && loadingId !== active.id && <p className="muted">New conversation. Ask a coding question to start.</p>}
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
          <button disabled={busy || !prompt.trim()}>{pendingId ? "Waiting…" : "Send"}</button>
        </form>
      </main>
    </div>
  );
}
