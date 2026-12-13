import { HttpError, chatSchema, createJsonApp, idParam, parse } from "../../shared/http.js";
import { buildMessages, describeMessages, invokeText } from "../../shared/llm.js";
import { TUTOR_SYSTEM_PROMPT } from "../../01-memory-tutor/prompt.js";
import * as defaultHistory from "./services/history.service.js";

/**
 * Same POST contract as 01, but history lives in MongoDB.
 * Errors: 400 invalid input, 404 unknown conversation (GET), 502 provider, 500 database.
 */
export function createApp({ llm, history = defaultHistory, log = console.log }) {
  return createJsonApp((app) => {
    app.post("/api/tutor/chat", async (req, res) => {
      const { conversationId, prompt } = parse(chatSchema, req.body);
      const previous = await history.getHistory(conversationId); // DB failure -> 500, model not called
      const messages = buildMessages(TUTOR_SYSTEM_PROMPT, previous, prompt);
      log(`[model input] mode=mongodb id=${conversationId} | ${describeMessages(messages)}`);

      const response = await invokeText(llm, messages); // 502 -> nothing written
      await history.saveTurn(conversationId, prompt, response); // awaited: no success before it is stored
      res.json({ conversationId, response });
    });

    // Plain database reads; no model call. Knowing an ID is enough to read it: IDs are not ownership.
    app.get("/api/conversations", async (_req, res) => {
      res.json(await history.listConversations());
    });

    app.get("/api/conversations/:id/messages", async (req, res) => {
      const conversationId = idParam(req);
      const messages = await history.getConversationMessages(conversationId);
      if (!messages) throw new HttpError(404, "Conversation not found");
      res.json({ conversationId, messages });
    });
  });
}
