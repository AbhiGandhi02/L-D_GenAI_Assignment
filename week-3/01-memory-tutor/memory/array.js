// Stage 2 (intermediate exercise, intentionally unsafe): one module-level array for everybody.
// The conversation ID is ignored, so every chat sees every other chat's messages.
const history = [];

export function createArrayMemory() {
  return {
    mode: "array",
    getHistory: (_conversationId) => [...history],
    appendTurn: (_conversationId, userText, assistantText) => {
      history.push({ role: "user", content: userText }, { role: "assistant", content: assistantText });
    },
    clear: () => {
      history.length = 0; // cannot clear one chat: wipes everyone's history
    },
  };
}
