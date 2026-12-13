import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "../03-persistent-memory/server/app.js";
import Conversation from "../03-persistent-memory/server/models/Conversation.js";
import Message from "../03-persistent-memory/server/models/Message.js";
import { call, fake, silent } from "./helpers.js";

let server;
before(async () => {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri(), { dbName: "test" });
  await Promise.all([Conversation.syncIndexes(), Message.syncIndexes()]);
});
beforeEach(() => Promise.all([Conversation.deleteMany({}), Message.deleteMany({})]));
after(async () => {
  await mongoose.disconnect();
  await server.stop();
});

const chat = (app, conversationId, prompt) => call(app, "POST", "/api/tutor/chat", { conversationId, prompt });
const app = (llm) => createApp({ llm, log: silent });
const texts = (llm, n) => llm.calls[n].messages.slice(1).map((m) => m.text);

test("first turn: one conversation, two messages, title from the first prompt", async () => {
  const r = await chat(app(fake("Closures keep scope.")), "c-1", "I am a beginner learning closures. ".repeat(5));
  assert.equal(r.status, 200);
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(await Message.countDocuments({ conversationId: "c-1" }), 2);
  const conv = await Conversation.findById("c-1").lean();
  assert.equal(conv.title.length, 100);
  assert.ok(conv.title.startsWith("I am a beginner learning closures."));
});

test("second turn: same metadata and title, four messages, history fed to the model in order", async () => {
  const llm = fake("Example: counter", "Simpler: add");
  await chat(app(llm), "c-1", "Explain closures");
  const first = await Conversation.findById("c-1").lean();
  await new Promise((r) => setTimeout(r, 5));
  await chat(app(llm), "c-1", "Simplify the previous example");
  assert.deepEqual(texts(llm, 1), ["Explain closures", "Example: counter", "Simplify the previous example"]);
  assert.deepEqual(llm.calls[1].messages.map((m) => m.type), ["system", "human", "ai", "human"]);
  const second = await Conversation.findById("c-1").lean();
  assert.equal(await Conversation.countDocuments(), 1);
  assert.equal(second.title, "Explain closures");
  assert.ok(second.updatedAt > first.updatedAt);
  assert.equal(await Message.countDocuments({ conversationId: "c-1" }), 4);
});

test("a fresh app instance (restart) still sees stored history; other IDs stay isolated", async () => {
  await chat(app(fake("ok")), "A", "My preferred language is JavaScript.");
  const llm = fake("JavaScript", "I don't know");
  await chat(app(llm), "A", "Which language do I prefer?");
  await chat(app(llm), "B", "Which language do I prefer?");
  assert.match(texts(llm, 0).join(" "), /JavaScript/);
  assert.deepEqual(texts(llm, 1), ["Which language do I prefer?"]);
});

test("equal timestamps are ordered by _id", async () => {
  const at = new Date("2026-12-13T00:00:00Z");
  const [a, b] = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
  await Conversation.create({ _id: "tie", title: "t" });
  await Message.collection.insertMany([
    { _id: b, conversationId: "tie", role: "assistant", content: "second", createdAt: at, updatedAt: at },
    { _id: a, conversationId: "tie", role: "user", content: "first", createdAt: at, updatedAt: at },
  ]);
  const r = await call(app(fake()), "GET", "/api/conversations/tie/messages");
  assert.deepEqual(r.body, { conversationId: "tie", messages: [{ role: "user", content: "first" }, { role: "assistant", content: "second" }] });
});

test("list: latest activity first with id/title/updatedAt only; unknown 404; invalid 400", async () => {
  const llm = fake("1", "2", "3");
  await chat(app(llm), "older", "Older chat");
  await new Promise((r) => setTimeout(r, 5));
  await chat(app(llm), "newer", "Newer chat");
  await new Promise((r) => setTimeout(r, 5));
  await chat(app(llm), "older", "Older chat again");
  const list = await call(app(llm), "GET", "/api/conversations");
  assert.deepEqual(list.body.map((c) => [c.id, c.title]), [["older", "Older chat"], ["newer", "Newer chat"]]);
  assert.deepEqual(Object.keys(list.body[0]).sort(), ["id", "title", "updatedAt"]);
  assert.equal((await call(app(llm), "GET", "/api/conversations/missing/messages")).status, 404);
  assert.equal((await call(app(llm), "GET", "/api/conversations/bad%20id/messages")).status, 400);
  assert.equal(llm.callCount, 3);
});

test("validation 400 and provider failure 502 write nothing", async () => {
  const llm = fake("never");
  for (const body of [{ prompt: "hi" }, { conversationId: "A", prompt: " " }]) {
    assert.equal((await call(app(llm), "POST", "/api/tutor/chat", body)).status, 400);
  }
  for (const reply of [new Error("down"), ""]) assert.equal((await chat(app(fake(reply)), "A", "hi")).status, 502);
  assert.equal(await Conversation.countDocuments(), 0);
  assert.equal(await Message.countDocuments(), 0);
});

test("database failures -> controlled 500, never a false success", async () => {
  const boom = async () => { throw Object.assign(new Error("connection refused"), { name: "MongoNetworkError" }); };
  const llm = fake("answer");
  const readFails = createApp({ llm, log: silent, history: { getHistory: boom } });
  const r1 = await chat(readFails, "A", "hi");
  assert.equal(r1.status, 500);
  assert.equal(llm.callCount, 0);
  const writeFails = createApp({ llm, log: silent, history: { getHistory: async () => [], saveTurn: boom } });
  const r2 = await chat(writeFails, "A", "hi");
  assert.equal(r2.status, 500);
  assert.equal(r2.body.response, undefined);
  const listFails = createApp({ llm, log: silent, history: { listConversations: boom } });
  assert.equal((await call(listFails, "GET", "/api/conversations")).status, 500);
});
