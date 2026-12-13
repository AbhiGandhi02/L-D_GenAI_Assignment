import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../01-memory-tutor/app.js";
import { createMemory } from "../01-memory-tutor/memory/index.js";
import { createMapMemory } from "../01-memory-tutor/memory/map.js";
import { call, fake, silent } from "./helpers.js";

const chat = (app, conversationId, prompt) => call(app, "POST", "/api/tutor/chat", { conversationId, prompt });
const roles = (llm, n) => llm.calls[n].messages.map((m) => m.type);
const texts = (llm, n) => llm.calls[n].messages.slice(1).map((m) => m.text);

// --- memory service unit tests (bonus: Node's built-in test runner, no dependencies) ---

test("map memory: isolated per ID, copies on read, clear removes one ID only", () => {
  const memory = createMapMemory();
  assert.deepEqual(memory.getHistory("unseen"), []);
  memory.appendTurn("A", "hi", "hello");
  memory.appendTurn("B", "yo", "hey");
  const copy = memory.getHistory("A");
  copy.push({ role: "user", content: "tamper" });
  assert.deepEqual(memory.getHistory("A"), [{ role: "user", content: "hi" }, { role: "assistant", content: "hello" }]);
  assert.equal(memory.clear("A"), true);
  assert.deepEqual(memory.getHistory("A"), []);
  assert.equal(memory.getHistory("B").length, 2);
  assert.equal(memory.size, 1);
});

// --- stage 1: stateless ---

test("stateless: a follow-up only sends system + current message, so the model cannot recall", async () => {
  const llm = fake("Noted.", "I don't know.");
  const app = createApp({ llm, memory: createMemory.stateless(), log: silent });
  await chat(app, "A", "My preferred language is JavaScript.");
  await chat(app, "A", "Which language do I prefer?");
  assert.deepEqual(roles(llm, 1), ["system", "human"]);
  assert.deepEqual(texts(llm, 1), ["Which language do I prefer?"]);
});

// --- stage 2: one global array (unsafe) ---

test("array: history is shared between IDs (the bug this stage demonstrates)", async () => {
  const memory = createMemory.array();
  memory.clear();
  const llm = fake("Noted JS.", "Noted Python.");
  const app = createApp({ llm, memory, log: silent });
  await chat(app, "student-A", "My preferred language is JavaScript.");
  await chat(app, "student-B", "My preferred language is Python.");
  assert.ok(texts(llm, 1).includes("My preferred language is JavaScript."), "B's model input leaked A's message");
  memory.clear();
});

// --- stage 3: Map ---

test("map: chronological system -> history -> current prompt, current prompt exactly once", async () => {
  const llm = fake("Example: counter()", "Simpler: add()");
  const app = createApp({ llm, log: silent });
  await chat(app, "chat-1", "Explain closures with a small example.");
  const r = await chat(app, "chat-1", "Simplify the previous example.");
  assert.deepEqual(r, { status: 200, body: { conversationId: "chat-1", response: "Simpler: add()" } });
  assert.deepEqual(roles(llm, 1), ["system", "human", "ai", "human"]);
  assert.deepEqual(texts(llm, 1), ["Explain closures with a small example.", "Example: counter()", "Simplify the previous example."]);
});

test("map: chat A and chat B are isolated", async () => {
  const llm = fake("ok", "ok", "JavaScript", "Python");
  const app = createApp({ llm, log: silent });
  await chat(app, "A", "My preferred language is JavaScript.");
  await chat(app, "B", "My preferred language is Python.");
  await chat(app, "A", "Which language do I prefer?");
  await chat(app, "B", "Which language do I prefer?");
  assert.match(texts(llm, 2).join(" "), /JavaScript/);
  assert.doesNotMatch(texts(llm, 2).join(" "), /Python/);
  assert.match(texts(llm, 3).join(" "), /Python/);
  assert.doesNotMatch(texts(llm, 3).join(" "), /JavaScript/);
});

test("map: clearing A empties A only; reusing the ID starts fresh", async () => {
  const llm = fake("a1", "b1", "a2", "b2");
  const app = createApp({ llm, log: silent });
  await chat(app, "A", "A says hi");
  await chat(app, "B", "B says hi");
  assert.equal((await call(app, "DELETE", "/api/tutor/conversations/A")).status, 204);
  await chat(app, "A", "A again");
  await chat(app, "B", "B again");
  assert.deepEqual(roles(llm, 2), ["system", "human"]);
  assert.deepEqual(texts(llm, 3), ["B says hi", "b1", "B again"]);
});

test("a new app instance (backend restart) has no Map history", async () => {
  const llm = fake("ok", "who?");
  await chat(createApp({ llm, log: silent }), "A", "I like JavaScript");
  await chat(createApp({ llm, log: silent }), "A", "What do I like?");
  assert.deepEqual(roles(llm, 1), ["system", "human"]);
});

test("validation: missing/invalid ID or empty prompt -> 400 with no model call", async () => {
  const llm = fake("never");
  const app = createApp({ llm, log: silent });
  for (const body of [{ prompt: "hi" }, { conversationId: "", prompt: "hi" }, { conversationId: "a b", prompt: "hi" }, { conversationId: "x".repeat(101), prompt: "hi" }, { conversationId: "A", prompt: "  " }, { conversationId: "A" }, "{bad"]) {
    assert.equal((await call(app, "POST", "/api/tutor/chat", body)).status, 400);
  }
  assert.equal((await call(app, "DELETE", "/api/tutor/conversations/bad%20id")).status, 400);
  assert.equal(llm.callCount, 0);
});

test("model failure or empty answer -> 502 and the successful history is unchanged", async () => {
  const memory = createMapMemory();
  const app = (llm) => createApp({ llm, memory, log: silent });
  await chat(app(fake("first answer")), "A", "first question");
  for (const reply of [new Error("provider down"), "  "]) {
    const r = await chat(app(fake(reply)), "A", "this one fails");
    assert.equal(r.status, 502);
    assert.doesNotMatch(JSON.stringify(r.body), /provider down/);
  }
  assert.deepEqual(memory.getHistory("A"), [{ role: "user", content: "first question" }, { role: "assistant", content: "first answer" }]);
});
