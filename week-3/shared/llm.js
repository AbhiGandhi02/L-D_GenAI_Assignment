import { HttpError } from "./http.js";

/** Invoke LangChain and return only the trimmed text. Failure or empty output -> 502. */
export async function invokeText(llm, messages, { timeoutMs = 60_000 } = {}) {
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

/**
 * The model input, in order: system prompt, this conversation's earlier turns, then the current
 * prompt exactly once. The model itself is stateless; this array is its only "memory".
 */
export function buildMessages(systemPrompt, history, prompt) {
  return [{ role: "system", content: systemPrompt }, ...history.map(({ role, content }) => ({ role, content })), { role: "user", content: prompt }];
}

/** Sanitized one-line view of what the model receives: roles and a short preview, never secrets. */
export function describeMessages(messages) {
  return messages
    .map((m) => `${m.role}(${m.role === "system" ? "tutor rules" : JSON.stringify(m.content.length > 48 ? m.content.slice(0, 45) + "..." : m.content)})`)
    .join(" -> ");
}
