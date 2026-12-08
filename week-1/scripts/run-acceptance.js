// Runs the acceptance scenarios against the real APIs and saves the transcript to evidence/.
//   npm run acceptance            all assignments
//   npm run acceptance -- 04 05   only these
// Status codes are checked automatically; judge the wording against "Expected" yourself.
import { mkdir, writeFile } from "node:fs/promises";
import { GoogleGenAI } from "@google/genai";
import { tool } from "langchain";
import { z } from "zod";
import { requireEnv } from "../shared/env.js";
import { createChatModel, createSearchTool } from "../shared/model.js";
import { post } from "../tests/helpers.js";
import { assignments } from "./scenarios.js";

const PAUSE_MS = 4000; // stay under free-tier rate limits
const wanted = process.argv.slice(2);
const selected = assignments.filter(({ id }) => !wanted.length || wanted.includes(id.slice(0, 2)));
const evidence = new URL("../evidence/", import.meta.url);
await mkdir(evidence, { recursive: true });

const failingSearch = tool(async () => JSON.stringify({ error: "Simulated outage" }), {
  name: "tavily_search",
  description: "Search the web",
  schema: z.object({ query: z.string() }),
});
const llm = createChatModel();
let failures = 0;

for (const { id, path, scenarios, needsSearch } of selected) {
  const { createApp } = await import(`../${id}/app.js`);
  const client = new GoogleGenAI({ apiKey: requireEnv("GEMINI_API_KEY") });
  const searchTool = needsSearch ? createSearchTool() : undefined;
  let report = `# Acceptance run: ${id}\n\n${new Date().toISOString()} | model: ${requireEnv("GEMINI_MODEL")}\n`;

  let logs = [];
  const log = (line) => { console.log(line); logs.push(line); };
  const deps = { llm, client, model: requireEnv("GEMINI_MODEL"), searchTool, log };
  const app = createApp(deps);

  for (const { name, expected, status, body, failSearch } of scenarios) {
    logs = [];
    const result = await post(failSearch ? createApp({ ...deps, searchTool: failingSearch }) : app, path, body);
    const ok = result.status === status;
    if (!ok) failures += 1;
    console.log(`${ok ? "ok  " : "FAIL"} ${id} | ${name} | HTTP ${result.status}`);
    const block = (text) => `\`\`\`\`text\n${text}\n\`\`\`\`\n`;
    report += `\n## ${name}\n\nExpected: ${expected}. HTTP ${status}; got ${result.status}${ok ? "" : " (MISMATCH)"}.\n\n`;
    report += `Request: POST ${path}\n\n${block(JSON.stringify(body, null, 2))}\nResponse:\n\n${block(result.body.response ?? JSON.stringify(result.body, null, 2))}`;
    if (logs.length) report += `\nTool log:\n\n${block(logs.join("\n"))}`;
    await writeFile(new URL(`${id}.md`, evidence), report);
    if (status !== 400) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  }
}
console.log(failures ? `${failures} status mismatch(es)` : "All status codes matched. Now review the wording in evidence/.");
process.exit(failures ? 1 : 0);
