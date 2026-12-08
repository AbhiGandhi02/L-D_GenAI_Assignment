import { AIMessage, tool } from "langchain";
import { z } from "zod";

export const ai = (text) => new AIMessage(text);
export const silent = () => {};

/** Run the app on a random port and POST one body (a string body is sent raw). */
export async function post(app, path, body) {
  const server = app.listen(0);
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

/** Offline stand-in for Tavily with the same name and result shapes. */
export const fakeSearch = (output) =>
  tool(async () => JSON.stringify(output), {
    name: "tavily_search",
    description: "search",
    schema: z.object({ query: z.string() }),
  });
