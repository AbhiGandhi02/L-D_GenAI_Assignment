// Stage 3: the memory service. One Map keyed by conversation ID, private to this module instance.
// Lives in server RAM only: lost on restart, unbounded in size, and an ID is not authentication.
export function createMapMemory() {
  const conversations = new Map();

  return {
    mode: "map",
    /** A copy, so callers cannot mutate stored history. Unseen IDs simply have no history. */
    getHistory(conversationId) {
      return conversations.has(conversationId) ? conversations.get(conversationId).map((m) => ({ ...m })) : [];
    },
    /** Called only after a successful, nonempty model answer, so both messages are stored together. */
    appendTurn(conversationId, userText, assistantText) {
      if (!conversations.has(conversationId)) conversations.set(conversationId, []);
      conversations.get(conversationId).push({ role: "user", content: userText }, { role: "assistant", content: assistantText });
    },
    /** Remove one conversation; others are untouched. Returns whether it existed. */
    clear(conversationId) {
      return conversations.delete(conversationId);
    },
    get size() {
      return conversations.size;
    },
  };
}
