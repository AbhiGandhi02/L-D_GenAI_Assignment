import mongoose from "mongoose";
import { createApp } from "../01-study-pilot/server/app.js";
import StudyGoal from "../01-study-pilot/server/models/StudyGoal.js";
import StudyPlan from "../01-study-pilot/server/models/StudyPlan.js";
import { utcDay } from "../01-study-pilot/server/lib/schedule.js";
import { emptyModel, pause } from "./report.js";

const DAY = 86_400_000;
const deadlineIn = (days) => new Date(utcDay(new Date()) + days * DAY);
const goal = (subject, days, extra = {}) =>
  StudyGoal.create({ subject, topics: ["Hooks", "Routing", "Redux"], deadline: deadlineIn(days), hoursPerDay: 1.5, proficiency: "Beginner", ...extra });

export async function run({ report, llm }) {
  const app = createApp({ llm });
  const plans = () => StudyPlan.countDocuments();

  report.section("Seed: React goal, deadline four days after today, 1.5 h/day, Beginner", "goal stored in MongoDB");
  const react = await goal("React (acceptance run)", 4);
  report.note(`Seeded goal \`${react.id}\` with deadline ${react.deadline.toISOString().slice(0, 10)}.`);

  report.section("Preview: 5 inclusive days, 7.5-hour budget, nothing saved", "HTTP 200, days 5, availableHours 7.5, StudyPlan count unchanged");
  const before = await plans();
  const preview = await report.request(app, "POST", "/api/plans/preview", { goalId: react.id }, 200);
  report.check("days = 5 and availableHours = 7.5", preview.body.days === 5 && preview.body.availableHours === 7.5);
  report.check(`StudyPlan count unchanged after preview (${before} -> ${await plans()})`, (await plans()) === before);
  await pause();

  report.section("Regenerate", "HTTP 200, a new draft, StudyPlan count still unchanged");
  const regen = await report.request(app, "POST", "/api/plans/preview", { goalId: react.id }, 200);
  report.check(`StudyPlan count unchanged after regenerate (${before} -> ${await plans()})`, (await plans()) === before);
  await pause();

  report.section("Deadline today", "HTTP 200 with a one-day plan");
  const today = await goal("React (deadline today)", 0);
  const one = await report.request(app, "POST", "/api/plans/preview", { goalId: today.id }, 200);
  report.check("days = 1 and availableHours = 1.5", one.body.days === 1 && one.body.availableHours === 1.5);
  await pause();

  report.section("Past deadline and over 30 days", "HTTP 400 and no model invocation");
  const calls = llm.calls;
  await report.request(app, "POST", "/api/plans/preview", { goalId: (await goal("Past", -1)).id }, 400);
  await report.request(app, "POST", "/api/plans/preview", { goalId: (await goal("Too long", 30)).id }, 400);
  report.check("model call count unchanged", llm.calls === calls);

  report.section("Confirm the previewed (student-edited) plan", "HTTP 201, one saved plan with source ai and the correct goalId; model not called");
  const callsBeforeConfirm = llm.calls;
  const edited = `${regen.body.generatedPlan}\n\nStudent note: I will do Day 3 in the morning.`;
  const confirmBody = { goalId: react.id, goalVersion: regen.body.goalVersion, generatedPlan: edited, previewId: regen.body.previewId };
  const saved = await report.request(app, "POST", "/api/plans/confirm", confirmBody, 201);
  const stored = await StudyPlan.findById(saved.body._id).lean();
  report.check("stored plan has source ai, goalId and the edited text", stored?.source === "ai" && String(stored.goalId) === react.id && stored.generatedPlan === edited);
  report.check(`StudyPlan count +1 (${before} -> ${await plans()})`, (await plans()) === before + 1);
  report.check("confirm did not call the model", llm.calls === callsBeforeConfirm);

  report.section("Bonus: duplicate confirmation (same previewId)", "HTTP 200 returning the same plan; no second document");
  const dup = await report.request(app, "POST", "/api/plans/confirm", confirmBody, 200);
  report.check("same plan id and count unchanged", dup.body._id === saved.body._id && (await plans()) === before + 1);

  report.section("Goal edited after preview", "HTTP 409, ask for a new preview; nothing saved");
  const stale = preview.body; // first preview, before the edit
  await StudyGoal.findByIdAndUpdate(react.id, { hoursPerDay: 2 });
  await report.request(app, "POST", "/api/plans/confirm", { goalId: react.id, goalVersion: stale.goalVersion, generatedPlan: stale.generatedPlan }, 409);
  report.check("count unchanged", (await plans()) === before + 1);

  report.section("Invalid ID / unknown ID / blank plan", "HTTP 400 / 404 / 400");
  await report.request(app, "POST", "/api/plans/preview", { goalId: "not-an-id" }, 400);
  await report.request(app, "POST", "/api/plans/preview", { goalId: new mongoose.Types.ObjectId().toString() }, 404);
  await report.request(app, "POST", "/api/plans/confirm", { goalId: react.id, goalVersion: stale.goalVersion, generatedPlan: "   " }, 400);

  report.section("Empty model answer (simulated: the model returns only whitespace)", "HTTP 502 and no saved plan");
  const n = await plans();
  await report.request(createApp({ llm: emptyModel }), "POST", "/api/plans/preview", { goalId: today.id }, 502);
  report.check("count unchanged", (await plans()) === n);

  report.section("Database unavailable", "controlled HTTP 500");
  const uri = mongoose.connection.getClient().options.srvHost;
  const dbName = mongoose.connection.name;
  await mongoose.disconnect();
  await report.request(app, "POST", "/api/plans/preview", { goalId: react.id }, 500);
  await mongoose.connect(process.env.MONGO_URI, { dbName });
  report.note(`Reconnected to ${uri ? "Atlas" : "the database"} after the outage test.`);

  report.section("Database records after the run", "the confirmed plan in MongoDB");
  const doc = await StudyPlan.findById(saved.body._id, { generatedPlan: 0 }).lean();
  report.note("```json\n" + JSON.stringify(doc, null, 2) + "\n```");
}
