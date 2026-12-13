/** POST one turn. Throws with the server's error message on any non-2xx status. */
export async function sendChat(conversationId, prompt) {
  const res = await fetch("/api/tutor/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conversationId, prompt }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status})`);
  if (data.conversationId !== conversationId || typeof data.response !== "string") throw new Error("Unexpected response from server");
  return data.response;
}

/** Bonus: clear the server-side Map history for one conversation ID. */
export async function clearServerHistory(conversationId) {
  const res = await fetch(`/api/tutor/conversations/${encodeURIComponent(conversationId)}`, { method: "DELETE" });
  if (!res.ok) throw new Error(`Could not clear server history (HTTP ${res.status})`);
}
