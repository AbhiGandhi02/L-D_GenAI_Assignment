import { ChatGoogle } from "@langchain/google";
import { requireEnv } from "./env.js";

/** The one LangChain Gemini client. Create it once at startup and pass it to createApp. */
export function createChatModel() {
  return new ChatGoogle({
    apiKey: requireEnv("GEMINI_API_KEY"),
    model: requireEnv("GEMINI_MODEL"),
    temperature: 0.2,
    maxRetries: 2,
    maxOutputTokens: 3000,
  });
}
