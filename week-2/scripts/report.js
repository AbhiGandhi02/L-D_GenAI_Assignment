import { writeFile } from "node:fs/promises";
import { call } from "../tests/helpers.js";

const fence = (text) => `\`\`\`\`text\n${text}\n\`\`\`\`\n`;
const LONG_TEXT = ["generatedPlan", "questionsText", "feedback", "draftFeedback", "finalFeedback"];

/** JSON for the record, with long AI text pulled out so it reads as plain text. */
function show(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return fence(JSON.stringify(body, null, 2));
  const rest = { ...body };
  let out = "";
  for (const key of LONG_TEXT) {
    if (typeof rest[key] === "string" && rest[key].length > 80) {
      out += `\n\`${key}\`:\n\n${fence(rest[key])}`;
      rest[key] = "(shown below)";
    }
  }
  return fence(JSON.stringify(rest, null, 2)) + out;
}

/** Collects one markdown evidence file; every request and response is recorded verbatim. */
export class Report {
  constructor(file, title, model) {
    this.file = file;
    this.text = `# Acceptance run: ${title}\n\n${new Date().toISOString()} | model: ${model} | database: MongoDB Atlas (synthetic data)\n`;
    this.failures = 0;
  }
  section(name, expected) {
    this.text += `\n## ${name}\n\nExpected: ${expected}\n`;
    console.log(`\n== ${name}`);
  }
  note(line) {
    this.text += `\n${line}\n`;
  }
  /** Send one request, record it, and check the status code. */
  async request(app, method, path, body, status) {
    const result = await call(app, method, path, body);
    const ok = result.status === status;
    if (!ok) this.failures += 1;
    console.log(`${ok ? "ok  " : "FAIL"} ${method} ${path} -> ${result.status} (expected ${status})`);
    this.text += `\n${method} ${path}: expected HTTP ${status}, got **${result.status}**${ok ? "" : " (MISMATCH)"}\n\n`;
    if (body !== undefined) this.text += `Request body:\n\n${fence(typeof body === "string" ? body : JSON.stringify(body, null, 2))}\n`;
    this.text += `Response:\n\n${show(result.body)}`;
    return result;
  }
  check(label, ok) {
    if (!ok) this.failures += 1;
    console.log(`${ok ? "ok  " : "FAIL"} ${label}`);
    this.text += `\nCheck: ${label}: **${ok ? "PASS" : "FAIL"}**\n`;
  }
  save() {
    return writeFile(this.file, this.text);
  }
}

/** Wrap the real model so the script can prove when it was (not) called. */
export function countingModel(llm) {
  const wrapped = { calls: 0, invoke: (...args) => ((wrapped.calls += 1), llm.invoke(...args)) };
  return wrapped;
}

/** Stand-ins used only for failure scenarios. */
export const failingModel = { invoke: async () => { throw new Error("Simulated provider outage"); } };
export const emptyModel = { invoke: async () => ({ text: "   " }) };
export const pause = (ms = 3000) => new Promise((r) => setTimeout(r, ms));
