import { fileURLToPath } from "node:url";
import { createApp } from "../01-memory-tutor/app.js";
import { createMemory } from "../01-memory-tutor/memory/index.js";
import { failingModel, pause, startProcess } from "./report.js";

const SERVER = fileURLToPath(new URL("../01-memory-tutor/server.js", import.meta.url));
const JS = "My preferred language is JavaScript. Please remember it.";
const PY = "My preferred language is Python. Please remember it.";
const ASK = "Which programming language did I say I prefer? Answer in one sentence.";

export async function run({ report, llm }) {
  const trace = [];
  const log = (line) => (trace.push(line), console.log(line));
  const chat = (app, conversationId, prompt, status = 200) => report.request(app, "POST", "/api/tutor/chat", { conversationId, prompt }, status);
  const showTrace = (from) => report.block("Model input trace (terminal log, sanitized)", trace.slice(from));

  // ---------- Stage 1 ----------
  report.section("Stage 1 - stateless: system + current message only", "the follow-up cannot be answered: the model never sees the first message");
  let app = createApp({ llm, memory: createMemory.stateless(), log });
  let t = trace.length;
  await chat(app, "chat-1", JS);
  await pause();
  await chat(app, "chat-1", ASK);
  showTrace(t);
  await pause();

  // ---------- Stage 2 ----------
  report.section("Stage 2 - one global array: shared-history risk", "chat B is told nothing, yet its model input contains chat A's message");
  const array = createMemory.array();
  array.clear();
  app = createApp({ llm, memory: array, log });
  t = trace.length;
  await chat(app, "student-A", JS);
  await pause();
  const leak = await chat(app, "student-B", ASK);
  showTrace(t);
  report.check("B's model input contained A's message (the array bug)", trace.slice(t)[1]?.includes("My preferred language is JavaScript"));
  report.note(`B's answer: "${leak.body.response?.slice(0, 160)}" (B never stated a preference).`);
  array.clear();
  await pause();

  // ---------- Stage 3 ----------
  const memory = createMemory.map();
  app = createApp({ llm, memory, log });

  report.section("Stage 3 - Map: chat A recalls JavaScript", "recalls JavaScript");
  t = trace.length;
  await chat(app, "chat-A", JS);
  await pause();
  const a = await chat(app, "chat-A", ASK);
  report.check("answer mentions JavaScript", /javascript/i.test(a.body.response));
  showTrace(t);
  await pause();

  report.section("Stage 3 - Map: chat B recalls Python, not A's information", "recalls Python; A's message absent from B's input");
  t = trace.length;
  await chat(app, "chat-B", PY);
  await pause();
  const b = await chat(app, "chat-B", ASK);
  report.check("answer mentions Python and not JavaScript", /python/i.test(b.body.response) && !/javascript/i.test(b.body.response));
  report.check("B's model input has no JavaScript message", !trace.slice(t).join(" ").includes("JavaScript"));
  showTrace(t);
  await pause();

  report.section("Ask to simplify the previous example", "uses the previous assistant message (visible in the model input)");
  t = trace.length;
  await chat(app, "closures-1", "I am a beginner learning closures. Explain with a small example.");
  await pause();
  await chat(app, "closures-1", "Simplify the previous example even more.");
  showTrace(t);
  report.check("second input = system -> user -> assistant -> user", /system\(.*\) -> user\(.*\) -> assistant\(.*\) -> user\(/.test(trace.at(-1)));
  await pause();

  report.section("Clear chat A, then chat again with the same ID", "HTTP 204; A's next request has empty previous history");
  await report.request(app, "DELETE", "/api/tutor/conversations/chat-A", undefined, 204);
  t = trace.length;
  await chat(app, "chat-A", ASK);
  showTrace(t);
  report.check("A's input is system + current message only", /\| system\(tutor rules\) -> user\([^)]*\)$/.test(trace.at(-1)));
  await pause();

  report.section("Chat B after clearing A", "B's history unaffected");
  t = trace.length;
  const b2 = await chat(app, "chat-B", ASK);
  showTrace(t);
  report.check("B still recalls Python", /python/i.test(b2.body.response));

  report.section("Missing ID / empty prompt / invalid ID", "HTTP 400, no model call");
  t = trace.length;
  await report.request(app, "POST", "/api/tutor/chat", { prompt: "hi" }, 400);
  await chat(app, "chat-A", "   ", 400);
  await chat(app, "has spaces!", "hi", 400);
  report.check("no model input logged", trace.length === t);

  report.section("Model failure (simulated provider outage)", "HTTP 502; successful-turn history unchanged");
  const before = JSON.stringify(memory.getHistory("chat-B"));
  await chat(createApp({ llm: failingModel, memory, log }), "chat-B", "This request fails", 502);
  report.check(`chat-B history unchanged (${memory.getHistory("chat-B").length} messages)`, JSON.stringify(memory.getHistory("chat-B")) === before);

  report.section("Restart the backend (real server process)", "after a restart the Map is empty, so the preference is forgotten");
  let server = await startProcess(SERVER, 4191);
  await chat(server.url, "restart-demo", JS);
  await server.stop();
  report.note("Server process stopped and started again.");
  server = await startProcess(SERVER, 4191);
  const n = server.lines.length;
  await pause();
  await chat(server.url, "restart-demo", ASK);
  report.block("Server terminal after restart", server.traceSince(n));
  report.check("the restarted server sent no history", /\| system\(tutor rules\) -> user\([^)]*\)$/.test(server.traceSince(n)[0] ?? ""));
  await server.stop();
}
