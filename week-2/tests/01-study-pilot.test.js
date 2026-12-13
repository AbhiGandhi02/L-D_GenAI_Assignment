import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../01-study-pilot/server/app.js";
import StudyGoal from "../01-study-pilot/server/models/StudyGoal.js";
import StudyPlan from "../01-study-pilot/server/models/StudyPlan.js";
import { inclusiveDays, planWindow } from "../01-study-pilot/server/lib/schedule.js";
import { call, fake, useDatabase, withDatabaseDown } from "./helpers.js";

useDatabase();
const NOW = new Date("2026-12-13T18:30:00Z");
const day = (offset) => new Date(Date.UTC(2026, 11, 13 + offset));
const app = (llm) => createApp({ llm, now: () => NOW });
const seed = (overrides = {}) =>
  StudyGoal.create({ subject: "React", topics: ["Hooks", "Routing", "Redux"], deadline: day(4), hoursPerDay: 1.5, proficiency: "Beginner", ...overrides });

test("calendar maths is inclusive and in UTC", () => {
  assert.equal(inclusiveDays(day(4), NOW), 5);
  assert.equal(inclusiveDays(day(0), NOW), 1);
  assert.equal(inclusiveDays(day(-1), NOW), 0);
  assert.equal(inclusiveDays(day(1), new Date("2026-12-13T23:59:59Z")), 2);
  const w = planWindow({ deadline: day(4), hoursPerDay: 1.5 }, NOW);
  assert.deepEqual(w, { days: 5, availableHours: 7.5, dates: ["2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17"] });
});

test("preview: 5 days / 7.5 h in the prompt, returns goalVersion, writes nothing", async () => {
  const goal = await seed();
  const llm = fake("Day 1 (2026-12-13) - 1.5 h\n- 60 min: Hooks", "Day 1 again");
  const r = await call(app(llm), "POST", "/api/plans/preview", { goalId: goal.id });
  assert.equal(r.status, 200);
  assert.equal(r.body.days, 5);
  assert.equal(r.body.availableHours, 7.5);
  assert.equal(r.body.goalVersion, goal.updatedAt.toISOString());
  assert.match(r.body.generatedPlan, /Hooks/);
  const [system, user] = llm.calls[0].messages;
  assert.match(system.text, /not instructions/);
  for (const piece of ["Hooks, Routing, Redux", "Beginner", "Days available: 5", "Hours per day: 1.5", "Total hours: 7.5", "Day 5: 2026-12-17"]) {
    assert.ok(user.text.includes(piece), piece);
  }
  // Regenerate: a second preview also writes nothing.
  assert.equal((await call(app(llm), "POST", "/api/plans/preview", { goalId: goal.id })).status, 200);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("preview: deadline today gives a one-day plan", async () => {
  const goal = await seed({ deadline: day(0) });
  const r = await call(app(fake("Day 1 (2026-12-13) - 1.5 h")), "POST", "/api/plans/preview", { goalId: goal.id });
  assert.equal(r.body.days, 1);
  assert.equal(r.body.availableHours, 1.5);
});

test("preview: past deadline or over 30 days -> 400 without calling the model", async () => {
  const llm = fake("never");
  for (const deadline of [day(-1), day(30)]) {
    const goal = await seed({ deadline });
    const r = await call(app(llm), "POST", "/api/plans/preview", { goalId: goal.id });
    assert.equal(r.status, 400);
  }
  assert.equal(llm.callCount, 0);
});

test("preview: invalid ID 400, unknown ID 404, model failure/empty 502", async () => {
  const llm = fake("never");
  for (const body of [{}, { goalId: "abc" }, { goalId: 5 }, "{bad"]) {
    assert.equal((await call(app(llm), "POST", "/api/plans/preview", body)).status, 400);
  }
  assert.equal((await call(app(llm), "POST", "/api/plans/preview", { goalId: "64b000000000000000000000" })).status, 404);
  assert.equal(llm.callCount, 0);
  const goal = await seed();
  for (const reply of [new Error("provider down"), "   "]) {
    const r = await call(app(fake(reply)), "POST", "/api/plans/preview", { goalId: goal.id });
    assert.equal(r.status, 502);
    assert.doesNotMatch(JSON.stringify(r.body), /provider down/);
  }
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("preview warns when the model invents extra days", async () => {
  const goal = await seed({ deadline: day(1) });
  const r = await call(app(fake("Day 1 (x) - 1.5 h\nDay 2 (y)\nDay 3 (z)")), "POST", "/api/plans/preview", { goalId: goal.id });
  assert.match(r.body.warnings[0], /Day 3, but only 2/);
});

test("confirm saves one ai plan with the edited text and does not call the model", async () => {
  const goal = await seed();
  const llm = fake("Day 1");
  const p = (await call(app(llm), "POST", "/api/plans/preview", { goalId: goal.id })).body;
  const body = { goalId: goal.id, goalVersion: p.goalVersion, generatedPlan: "Day 1 edited by student", previewId: p.previewId };
  const r = await call(app(llm), "POST", "/api/plans/confirm", body);
  assert.equal(r.status, 201);
  assert.equal(r.body.source, "ai");
  assert.equal(r.body.goalId, goal.id);
  assert.equal(r.body.generatedPlan, "Day 1 edited by student");
  assert.equal(llm.callCount, 1);
  // Bonus: a duplicate click with the same previewId returns the same plan, no second document.
  const again = await call(app(llm), "POST", "/api/plans/confirm", body);
  assert.equal(again.status, 200);
  assert.equal(again.body._id, r.body._id);
  assert.equal(await StudyPlan.countDocuments(), 1);
});

test("confirm: goal edited after preview -> 409; bad input 400; unknown goal 404", async () => {
  const goal = await seed();
  const version = goal.updatedAt.toISOString();
  await new Promise((resolve) => setTimeout(resolve, 5));
  await StudyGoal.findByIdAndUpdate(goal.id, { hoursPerDay: 3 });
  const ok = { goalId: goal.id, goalVersion: version, generatedPlan: "Day 1" };
  assert.equal((await call(app(fake()), "POST", "/api/plans/confirm", ok)).status, 409);
  const fresh = (await StudyGoal.findById(goal.id)).updatedAt.toISOString();
  for (const bad of [{ ...ok, goalVersion: fresh, generatedPlan: "  " }, { ...ok, goalVersion: fresh, generatedPlan: "x".repeat(50_001) }, { ...ok, goalVersion: "yesterday" }, { ...ok, goalId: "nope" }]) {
    assert.equal((await call(app(fake()), "POST", "/api/plans/confirm", bad)).status, 400);
  }
  assert.equal((await call(app(fake()), "POST", "/api/plans/confirm", { ...ok, goalId: "64b000000000000000000000" })).status, 404);
  assert.equal(await StudyPlan.countDocuments(), 0);
});

test("confirm revalidates the date: deadline passed since preview -> 400", async () => {
  const goal = await seed({ deadline: day(0) });
  const later = createApp({ llm: fake(), now: () => new Date("2026-12-14T01:00:00Z") });
  const r = await call(later, "POST", "/api/plans/confirm", { goalId: goal.id, goalVersion: goal.updatedAt.toISOString(), generatedPlan: "Day 1" });
  assert.equal(r.status, 400);
});

test("database outage -> controlled 500", async () => {
  const goal = await seed();
  const llm = fake("Day 1");
  const r = await withDatabaseDown(() => call(app(llm), "POST", "/api/plans/preview", { goalId: goal.id }));
  assert.equal(r.status, 500);
  assert.equal(llm.callCount, 0);
});
