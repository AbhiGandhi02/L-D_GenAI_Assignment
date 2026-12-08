import { AIMessage, ToolMessage, createAgent, createMiddleware } from "langchain";

const REQUEST_TIMEOUT_MS = 120_000;

/** Logs tools that really executed: this runs around LangChain's execution step. */
function toolLogger(log) {
  return createMiddleware({
    name: "toolLogger",
    wrapToolCall: async (request, handler) => {
      const { name, args } = request.toolCall;
      log(`[tool call]   ${name} ${JSON.stringify(args)}`);
      const result = await handler(request);
      const text = String(result?.text ?? "");
      log(`[tool result] ${name} ${text.length > 300 ? `${text.slice(0, 300)}...` : text}`);
      return result;
    },
  });
}

/**
 * Create an agent once and return a function that runs it for one request.
 * Resolves to the final answer text plus the tool messages (server-side use only).
 */
export function createAgentRunner({ model, tools, systemPrompt, log = console.log }) {
  const agent = createAgent({ model, tools, systemPrompt, middleware: [toolLogger(log)] });

  return async function run(content, configurable = {}) {
    const { messages } = await agent.invoke(
      { messages: [{ role: "user", content }] },
      { configurable, recursionLimit: 30, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    );
    const last = messages.at(-1);
    // A trailing tool call or tool result is not an answer.
    const isAnswer = AIMessage.isInstance(last) && !last.tool_calls?.length;
    return {
      text: isAnswer ? last.text.trim() : "",
      toolMessages: messages.filter((message) => ToolMessage.isInstance(message)),
    };
  };
}
