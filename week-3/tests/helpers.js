import { AIMessage, fakeModel } from "langchain";

export const ai = (text) => new AIMessage(text);
export const fake = (...replies) => replies.reduce((m, r) => (r instanceof Error ? m.respond(r) : m.respond(ai(r))), fakeModel());
export const silent = () => {};

/** Run the app on a random port for one request. A string body is sent raw. */
export async function call(app, method, path, body) {
  const server = app.listen(0);
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method,
      headers: { "content-type": "application/json" },
      ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

