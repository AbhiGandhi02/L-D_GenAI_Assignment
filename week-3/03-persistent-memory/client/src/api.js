async function request(path, options) {
  const res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status})`);
  return data;
}

export async function sendChat(conversationId, prompt) {
  const data = await request("/api/tutor/chat", { method: "POST", body: JSON.stringify({ conversationId, prompt }) });
  if (data.conversationId !== conversationId || typeof data.response !== "string") throw new Error("Unexpected response from server");
  return data.response;
}

export const listConversations = () => request("/api/conversations");
export const getMessages = (id) => request(`/api/conversations/${encodeURIComponent(id)}/messages`);
