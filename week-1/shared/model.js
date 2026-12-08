import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";
import { requireEnv } from "./env.js";

/** Call once at startup; the returned client is reused for every request. */
export function createChatModel() {
  return new ChatGoogle({
    apiKey: requireEnv("GEMINI_API_KEY"),
    model: requireEnv("GEMINI_MODEL"),
    temperature: 0.2,
    maxRetries: 2,
  });
}

export function createSearchTool() {
  return new TavilySearch({
    tavilyApiKey: requireEnv("TAVILY_API_KEY"),
    maxResults: 5,
    topic: "general",
    searchDepth: "basic",
  });
}
