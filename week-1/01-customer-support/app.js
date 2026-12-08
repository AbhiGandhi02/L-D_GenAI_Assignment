import { z } from "zod";
import { createTextApp, requiredText } from "../shared/http.js";
import { SYSTEM_INSTRUCTION, TONES, buildPrompt } from "./prompt.js";

const schema = z.object({
  customerName: requiredText(100),
  complaint: requiredText(),
  tone: z.enum(TONES),
});

/** @param client a reusable GoogleGenAI client */
export function createApp({ client, model }) {
  return createTextApp({
    path: "/support/reply",
    schema,
    handler: async (input) => {
      const result = await client.models.generateContent({
        model,
        contents: buildPrompt(input),
        config: { systemInstruction: SYSTEM_INSTRUCTION, temperature: 0.3 },
      });
      return result.text;
    },
  });
}
