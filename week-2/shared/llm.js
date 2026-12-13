import { HttpError } from "./http.js";

/**
 * Reusable LangChain invocation layer.
 * Returns only the final trimmed text; provider errors and empty answers become HTTP 502,
 * so callers can never persist a failed generation.
 */
export async function invokeText(llm, messages, { timeoutMs = 90_000 } = {}) {
  let message;
  try {
    message = await llm.invoke(messages, { signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    console.error("[llm] provider failure:", error.name, error.message?.slice(0, 200));
    throw new HttpError(502, "The AI service failed. Please try again.");
  }
  const text = typeof message?.text === "string" ? message.text.trim() : "";
  if (!text) throw new HttpError(502, "The AI service returned an empty answer. Please try again.");
  return text;
}
