import { createJsonApp, chatSchema, idParam, parse } from "../shared/http.js";
import { buildMessages, describeMessages, invokeText } from "../shared/llm.js";
import { TUTOR_SYSTEM_PROMPT } from "./prompt.js";
import { createMapMemory } from "./memory/map.js";

/** deps: { llm, memory = Map memory, log }. */
export function createApp({ llm, memory = createMapMemory(), log = console.log }) {
  return createJsonApp((app) => {
    app.post("/api/tutor/chat", async (req, res) => {
      const { conversationId, prompt } = parse(chatSchema, req.body); // 400 before any model call
      const messages = buildMessages(TUTOR_SYSTEM_PROMPT, memory.getHistory(conversationId), prompt);
      log(`[model input] mode=${memory.mode} id=${conversationId} | ${describeMessages(messages)}`);

      const response = await invokeText(llm, messages); // 502 -> history untouched
      memory.appendTurn(conversationId, prompt, response); // store the pair only after success
      res.json({ conversationId, response });
    });

    app.delete("/api/tutor/conversations/:id", (req, res) => {
      memory.clear(idParam(req));
      res.status(204).end();
    });
  });
}
