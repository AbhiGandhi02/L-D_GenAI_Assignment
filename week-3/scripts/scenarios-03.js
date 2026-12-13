import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { requireEnv } from "../shared/env.js";
import { createApp } from "../03-persistent-memory/server/app.js";
import Conversation from "../03-persistent-memory/server/models/Conversation.js";
import Message from "../03-persistent-memory/server/models/Message.js";
import { failingModel, pause, startProcess } from "./report.js";

const SERVER = fileURLToPath(new URL("../03-persistent-memory/server/index.js", import.meta.url));
const DB = "week3_tutor";
const PORT = 4193;

export async function run({ report }) {
  await mongoose.connect(requireEnv("MONGO_URI"), { dbName: DB, serverSelectionTimeoutMS: 8000 });
  const counts = async (id) => `conversations with this ID: ${await Conversation.countDocuments({ _id: id })}, messages: ${await Message.countDocuments({ conversationId: id })}`;
  const first = randomUUID();
  const other = randomUUID();
  const chat = (target, conversationId, prompt, status = 200) => report.request(target, "POST", "/api/tutor/chat", { conversationId, prompt }, status);

  let server = await startProcess(SERVER, PORT, { MONGO_DB: DB });

  report.section("Fresh ID, successful first turn", "one conversation document and two message documents");
  await chat(server.url, first, "I am a beginner and my preferred language is JavaScript. Explain closures with a small example.");
  const c1 = await counts(first);
  report.note(`MongoDB after turn 1 -> ${c1}`);
  report.check("1 conversation, 2 messages", c1.endsWith("ID: 1, messages: 2"));
  const meta1 = await Conversation.findById(first).lean();
  await pause();

  report.section("Second turn with the same ID", "same metadata (title kept, updatedAt moves), four messages");
  let n = server.lines.length;
  await chat(server.url, first, "Simplify the previous example even more.");
  const meta2 = await Conversation.findById(first).lean();
  const c2 = await counts(first);
  report.note(`MongoDB after turn 2 -> ${c2}`);
  report.check("1 conversation, 4 messages", c2.endsWith("ID: 1, messages: 4"));
  report.check("title unchanged, createdAt unchanged, updatedAt later", meta2.title === meta1.title && +meta2.createdAt === +meta1.createdAt && meta2.updatedAt > meta1.updatedAt);
  report.block("Server terminal (model input)", server.traceSince(n));
  await pause();

  report.section("Restart backend and reuse the ID", "stored history (from MongoDB) informs the response");
  await server.stop();
  report.note("Server process stopped and started again.");
  server = await startProcess(SERVER, PORT, { MONGO_DB: DB });
  n = server.lines.length;
  const recall = await chat(server.url, first, "Which programming language did I say I prefer? One sentence.");
  report.block("Server terminal after restart (model input)", server.traceSince(n));
  report.check("answer mentions JavaScript", /javascript/i.test(recall.body?.response ?? ""));
  report.check("model input had 4 stored messages before the new prompt", (server.traceSince(n)[0]?.match(/ -> /g) ?? []).length === 5);
  await pause();

  report.section("Send a different ID", "no messages from the first conversation in context");
  n = server.lines.length;
  const iso = await chat(server.url, other, "Which programming language did I say I prefer? One sentence.");
  report.block("Server terminal (model input)", server.traceSince(n));
  report.check("model input is system + current prompt only", /\| system\(tutor rules\) -> user\([^)]*\)$/.test(server.traceSince(n)[0] ?? ""));
  report.check("answer does not claim JavaScript", !/javascript/i.test(iso.body?.response ?? ""));

  report.section("List conversations", "correct titles, latest activity first; only id/title/updatedAt");
  const list = await report.request(server.url, "GET", "/api/conversations", undefined, 200);
  report.check("newest two are the second then first conversation", list.body[0]?.id === other && list.body[1]?.id === first);

  report.section("Read an existing conversation / unknown / invalid ID", "ordered messages / HTTP 404 / HTTP 400");
  const msgs = await report.request(server.url, "GET", `/api/conversations/${first}/messages`, undefined, 200);
  report.check("6 messages alternating user/assistant", msgs.body.messages.length === 6 && msgs.body.messages.every((m, i) => m.role === (i % 2 ? "assistant" : "user")));
  await report.request(server.url, "GET", `/api/conversations/${randomUUID()}/messages`, undefined, 404);
  await report.request(server.url, "GET", "/api/conversations/bad%20id!/messages", undefined, 400);
  await report.request(server.url, "POST", "/api/tutor/chat", { conversationId: first, prompt: " " }, 400);
  await server.stop();

  report.section("Provider failure (simulated outage, in-process app on the same database)", "HTTP 502; no new turn written");
  const before = await counts(first);
  await chat(createApp({ llm: failingModel, log: () => {} }), first, "This request fails", 502);
  report.check(`counts unchanged (${before})`, (await counts(first)) === before);

  report.section("Synthetic database records", "Conversation and Message documents as stored (content shortened)");
  const conv = await Conversation.findById(first).lean();
  const docs = await Message.find({ conversationId: first }).sort({ createdAt: 1, _id: 1 }).lean();
  report.note("Conversation:\n\n```json\n" + JSON.stringify(conv, null, 2) + "\n```");
  report.note("Messages:\n\n```json\n" + JSON.stringify(docs.map((d) => ({ ...d, content: d.content.slice(0, 60) + (d.content.length > 60 ? "..." : "") })), null, 2) + "\n```");
  report.note("Retrieval for the model: `Message.find({ conversationId }, { role: 1, content: 1 }).sort({ createdAt: 1, _id: 1 }).lean()`, mapped to `{ role, content }`, placed between the system prompt and the new user prompt.");
  const indexes = await Message.collection.indexes();
  report.check("compound index conversationId_1_createdAt_1__id_1 exists", indexes.some((i) => i.name === "conversationId_1_createdAt_1__id_1"));

  report.section("Database unavailable", "controlled HTTP 500; no false success");
  await mongoose.disconnect();
  const down = createApp({ llm: failingModel, log: () => {} });
  await chat(down, first, "Is anyone there?", 500);
  await report.request(down, "GET", "/api/conversations", undefined, 500);
}
