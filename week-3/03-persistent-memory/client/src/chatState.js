// Pure, immutable helpers for the chat list. No React here, so they can be unit-tested with node:test.
// State shape: { activeId, order: [id], chats: { [id]: { id, title, messages: [{ key, role, text, status }], error } } }

export const NEW_TITLE = "New chat";

export const titleFrom = (text) => {
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > 40 ? clean.slice(0, 37) + "..." : clean;
};

export const emptyState = () => ({ activeId: null, order: [], chats: {} });

/** Add a chat with its own ID and an empty transcript, and select it. */
export function addChat(state, id) {
  return {
    activeId: id,
    order: [id, ...state.order],
    chats: { ...state.chats, [id]: { id, title: NEW_TITLE, messages: [], error: "" } },
  };
}

export const selectChat = (state, id) => (state.chats[id] ? { ...state, activeId: id } : state);

function updateChat(state, id, fn) {
  const chat = state.chats[id];
  return chat ? { ...state, chats: { ...state.chats, [id]: fn(chat) } } : state;
}

/** The user's message, shown immediately as pending in the chat it was typed in. */
export function addUserMessage(state, id, key, text) {
  return updateChat(state, id, (chat) => ({
    ...chat,
    title: chat.title === NEW_TITLE ? titleFrom(text) : chat.title,
    error: "",
    messages: [...chat.messages, { key, role: "user", text, status: "pending" }],
  }));
}

/** The reply goes into the originating chat `id`, whichever chat is active now. */
export function addReply(state, id, userKey, text) {
  return updateChat(state, id, (chat) => ({
    ...chat,
    messages: [
      ...chat.messages.map((m) => (m.key === userKey ? { ...m, status: "sent" } : m)),
      { key: `${userKey}-reply`, role: "assistant", text, status: "sent" },
    ],
  }));
}

/** A failed request adds no assistant message; the user message is marked as unanswered. */
export function markFailed(state, id, userKey, error) {
  return updateChat(state, id, (chat) => ({
    ...chat,
    error,
    messages: chat.messages.map((m) => (m.key === userKey ? { ...m, status: "failed" } : m)),
  }));
}

/** Bonus: remove a chat from the local list; selects the next chat or creates one if none is left. */
export function removeChat(state, id, newId) {
  const { [id]: _removed, ...chats } = state.chats;
  const order = state.order.filter((x) => x !== id);
  const next = { ...state, chats, order, activeId: state.activeId === id ? order[0] ?? null : state.activeId };
  return next.activeId ? next : addChat(next, newId);
}

// --- Bonus for 03: chats saved in MongoDB reopen after a browser refresh. ---

/** Add server conversations (newest first) after any local chats; their messages load on demand. */
export function mergeServerChats(state, list) {
  const chats = { ...state.chats };
  const order = [...state.order];
  for (const { id, title } of list) {
    if (chats[id]) continue;
    chats[id] = { id, title, messages: [], error: "", saved: true, loaded: false };
    order.push(id);
  }
  return { ...state, chats, order };
}

/** Replace a saved chat's transcript with the stored messages from the server. */
export function setLoadedMessages(state, id, messages) {
  const chat = state.chats[id];
  if (!chat) return state;
  const loaded = messages.map((m, i) => ({ key: `db-${i}`, role: m.role, text: m.content, status: "sent" }));
  return { ...state, chats: { ...state.chats, [id]: { ...chat, loaded: true, messages: [...loaded, ...chat.messages.filter((m) => !m.key.startsWith("db-"))] } } };
}
