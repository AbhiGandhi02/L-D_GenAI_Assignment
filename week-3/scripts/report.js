import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { call } from "../tests/helpers.js";

const fence = (text) => `\`\`\`\`text\n${text}\n\`\`\`\`\n`;

/** One markdown evidence file. A target is an Express app (in-process) or a base URL (real server). */
export class Report {
  constructor(file, title, model) {
    this.file = file;
    this.text = `# Acceptance run: ${title}\n\n${new Date().toISOString()} | model: ${model}\n`;
    this.failures = 0;
  }
  section(name, expected) {
    this.text += `\n## ${name}\n\nExpected: ${expected}\n`;
    console.log(`\n== ${name}`);
  }
  note(line) {
    this.text += `\n${line}\n`;
  }
  block(title, lines) {
    this.text += `\n${title}:\n\n${fence(Array.isArray(lines) ? lines.join("\n") : lines)}`;
  }
  async request(target, method, path, body, status) {
    const result = typeof target === "string" ? await httpCall(target, method, path, body) : await call(target, method, path, body);
    const ok = result.status === status;
    if (!ok) this.failures += 1;
    console.log(`${ok ? "ok  " : "FAIL"} ${method} ${path} -> ${result.status} (expected ${status})`);
    this.text += `\n${method} ${path}: expected HTTP ${status}, got **${result.status}**${ok ? "" : " (MISMATCH)"}\n\n`;
    if (body !== undefined) this.text += `Request body:\n\n${fence(JSON.stringify(body, null, 2))}\n`;
    const shown = typeof result.body?.response === "string" ? `conversationId: ${result.body.conversationId}\n\n${result.body.response}` : JSON.stringify(result.body, null, 2);
    this.text += `Response:\n\n${fence(shown ?? "(no body)")}`;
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

async function httpCall(base, method, path, body) {
  const response = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

/** Start a real server process and collect its terminal output (the [model input] trace). */
export async function startProcess(script, port, env = {}) {
  const child = spawn(process.execPath, [script], { env: { ...process.env, ...env, PORT: String(port) }, stdio: ["ignore", "pipe", "pipe"] });
  const lines = [];
  const onData = (chunk) => lines.push(...chunk.toString().split("\n").filter(Boolean));
  child.stdout.on("data", onData);
  child.stderr.on("data", onData);
  await new Promise((resolve, reject) => {
    const timer = setInterval(() => {
      if (lines.some((l) => l.includes("running on"))) (clearInterval(timer), resolve());
      if (child.exitCode !== null) (clearInterval(timer), reject(new Error(`server exited: ${lines.join(" | ")}`)));
    }, 100);
  });
  return {
    url: `http://127.0.0.1:${port}`,
    lines,
    traceSince: (n) => lines.slice(n).filter((l) => l.startsWith("[model input]")),
    stop: () => new Promise((resolve) => (child.once("exit", resolve), child.kill("SIGTERM"))),
  };
}

export const failingModel = { invoke: async () => { throw new Error("Simulated provider outage"); } };
export const pause = (ms = 3000) => new Promise((r) => setTimeout(r, ms));
