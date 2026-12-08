import { z } from "zod";
import { createTextApp, requiredText } from "../shared/http.js";
import { buildMessages } from "./prompt.js";

const schema = z.object({
  topic: requiredText(200),
  difficulty: requiredText(50),
  question: requiredText(),
  candidateAnswer: requiredText(),
  referenceAnswer: requiredText().optional(), // bonus
});

export function createApp({ llm }) {
  return createTextApp({
    path: "/interview/evaluate",
    schema,
    handler: async (input) => {
      const message = await llm.invoke(buildMessages(input), { signal: AbortSignal.timeout(60_000) });
      return message.text;
    },
  });
}
