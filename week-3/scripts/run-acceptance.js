// Live acceptance runs against real Gemini (and MongoDB for 03). Saves evidence/<folder>.md.
//   npm run acceptance            01 and 03     npm run acceptance -- 03   only 03
// 02 is a browser UI: see evidence/02-multi-chat-ui.md (browser screenshots + network IDs).
import { requireEnv } from "../shared/env.js";
import { createChatModel } from "../shared/model.js";
import { Report } from "./report.js";

const runs = { "01": "01-memory-tutor", "03": "03-persistent-memory" };
const wanted = process.argv.slice(2);
const llm = createChatModel();
let failures = 0;

for (const [id, folder] of Object.entries(runs)) {
  if (wanted.length && !wanted.includes(id)) continue;
  const report = new Report(new URL(`../evidence/${folder}.md`, import.meta.url), folder, requireEnv("GEMINI_MODEL"));
  const { run } = await import(`./scenarios-${id}.js`);
  try {
    await run({ report, llm });
  } catch (error) {
    report.failures += 1;
    report.note(`Script error: ${error.message}`);
    console.error(error);
  }
  await report.save();
  failures += report.failures;
}
console.log(failures ? `\n${failures} failed check(s)` : "\nAll checks passed. Review the wording in evidence/.");
process.exit(failures ? 1 : 0);
