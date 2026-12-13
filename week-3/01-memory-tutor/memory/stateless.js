// Stage 1: no memory. The model only ever sees the system prompt and the current message.
export function createStatelessMemory() {
  return {
    mode: "stateless",
    getHistory: () => [],
    appendTurn: () => {},
    clear: () => {},
  };
}
