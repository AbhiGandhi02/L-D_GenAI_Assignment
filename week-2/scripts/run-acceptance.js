// Runs every acceptance scenario against real Gemini and MongoDB, saving evidence/<id>.md.
//   npm run acceptance            all three
//   npm run acceptance -- 02      only these
// Status codes and database counts are checked automatically; review the AI wording yourself.
import mongoose from "mongoose";
import { requireEnv } from "../shared/env.js";
import { createChatModel } from "../shared/model.js";
import { Report, countingModel } from "./report.js";

const runs = {
  "01": ["01-study-pilot", "week2_studypilot"],
  "02": ["02-interview-prep", "week2_interview_prep"],
  "03": ["03-project-reviewer", "week2_project_reviewer"],
};
const wanted = process.argv.slice(2);
const llm = createChatModel();
let failures = 0;

for (const [id, [folder, dbName]] of Object.entries(runs)) {
  if (wanted.length && !wanted.includes(id)) continue;
  await mongoose.connect(requireEnv("MONGO_URI"), { dbName, serverSelectionTimeoutMS: 8000 });
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  const report = new Report(new URL(`../evidence/${folder}.md`, import.meta.url), folder, requireEnv("GEMINI_MODEL"));
  const { run } = await import(`./scenarios-${id}.js`);
  try {
    await run({ report, llm: countingModel(llm) });
  } catch (error) {
    report.failures += 1;
    report.note(`Script error: ${error.message}`);
    console.error(error);
  }
  await report.save();
  failures += report.failures;
  await mongoose.disconnect();
}
console.log(failures ? `\n${failures} failed check(s)` : "\nAll checks passed. Review the wording in evidence/.");
process.exit(failures ? 1 : 0);
