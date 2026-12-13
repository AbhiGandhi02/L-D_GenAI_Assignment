import { after, before, beforeEach } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { AIMessage, fakeModel } from "langchain";

export const ai = (text) => new AIMessage(text);
export const fake = (...replies) => replies.reduce((m, r) => (r instanceof Error ? m.respond(r) : m.respond(ai(r))), fakeModel());

/** Start an in-memory MongoDB for this test file and wipe it between tests. */
export function useDatabase() {
  let server;
  before(async () => {
    server = await MongoMemoryServer.create();
    await mongoose.connect(server.getUri(), { dbName: "test" });
    await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((m) => m.deleteMany({})));
  });
  after(async () => {
    await mongoose.disconnect();
    await server.stop();
  });
}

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

/** Simulate a database outage for one block, then reconnect. */
export async function withDatabaseDown(fn) {
  const uri = mongoose.connection.getClient().options.hosts.map((h) => `mongodb://${h}`)[0];
  await mongoose.disconnect();
  try {
    return await fn();
  } finally {
    await mongoose.connect(uri, { dbName: "test" });
  }
}
