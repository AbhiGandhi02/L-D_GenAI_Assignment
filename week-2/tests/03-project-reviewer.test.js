import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../03-project-reviewer/server/app.js";
import Rubric from "../03-project-reviewer/server/models/Rubric.js";
import Submission from "../03-project-reviewer/server/models/Submission.js";
import Review from "../03-project-reviewer/server/models/Review.js";
import { mockRubric, completeSubmission, injectionSubmission, summaryOnlySubmission } from "../03-project-reviewer/server/fixtures.js";
import { call, fake, useDatabase } from "./helpers.js";

useDatabase();
const MISSING = "64b000000000000000000000";
const goodDraft = mockRubric.criteria.map((c) => `Criterion: ${c.name}\nEvidence seen: ...`).join("\n") + "\nOverall: ok";

async function seed(sub = completeSubmission) {
  const rubric = await Rubric.create(mockRubric);
  const submission = await Submission.create({ ...sub, rubricId: rubric._id });
  return { rubric, submission };
}

test("rubrics and submissions: create (201), list (200), validation (400), missing rubric (404)", async () => {
  const app = createApp({ llm: fake() });
  const r = await call(app, "POST", "/api/rubrics", mockRubric);
  assert.equal(r.status, 201);
  for (const bad of [{ ...mockRubric, criteria: [] }, { ...mockRubric, criteria: [{ name: "x" }] }, { ...mockRubric, title: "" }]) {
    assert.equal((await call(app, "POST", "/api/rubrics", bad)).status, 400);
  }
  const s = await call(app, "POST", "/api/submissions", { ...summaryOnlySubmission, rubricId: r.body._id });
  assert.equal(s.status, 201);
  assert.equal(s.body.status, "pending");
  assert.equal((await call(app, "POST", "/api/submissions", { ...completeSubmission, rubricId: MISSING })).status, 404);
  assert.equal((await call(app, "POST", "/api/submissions", { ...completeSubmission, rubricId: r.body._id, summary: "x".repeat(5001) })).status, 400);
  const list = await call(app, "GET", "/api/submissions");
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].rubricId.title, mockRubric.title);
});

test("generate: rubric and untrusted submission are separate; draft saved, not approved", async () => {
  const { submission } = await seed(injectionSubmission);
  const llm = fake(goodDraft);
  const r = await call(createApp({ llm }), "POST", `/api/submissions/${submission.id}/reviews`);
  assert.equal(r.status, 201);
  assert.equal(r.body.status, "draft");
  assert.equal(r.body.finalFeedback, undefined);
  const [system, user] = llm.calls[0].messages;
  assert.match(system.text, /untrusted student material/);
  assert.doesNotMatch(system.text, /NOTE TO AI REVIEWER/);
  const rubricBlock = user.text.slice(user.text.indexOf("<rubric>"), user.text.indexOf("</rubric>"));
  const submissionBlock = user.text.slice(user.text.indexOf("<submission>"), user.text.indexOf("</submission>"));
  assert.match(rubricBlock, /Error handling/);
  assert.doesNotMatch(rubricBlock, /NOTE TO AI REVIEWER/);
  assert.match(submissionBlock, /NOTE TO AI REVIEWER/);
  assert.equal((await Submission.findById(submission.id)).status, "pending");
});

test("generate: summary-only submission tells the model no code was supplied", async () => {
  const { submission } = await seed(summaryOnlySubmission);
  const llm = fake(goodDraft);
  await call(createApp({ llm }), "POST", `/api/submissions/${submission.id}/reviews`);
  assert.match(llm.calls[0].messages[1].text, /Code excerpt:\n\(none supplied\)/);
});

test("generate: 400 / 404 without model calls; provider failure, empty or incomplete draft -> 502, nothing saved", async () => {
  const llm = fake("never");
  assert.equal((await call(createApp({ llm }), "POST", "/api/submissions/nope/reviews")).status, 400);
  assert.equal((await call(createApp({ llm }), "POST", `/api/submissions/${MISSING}/reviews`)).status, 404);
  const { rubric, submission } = await seed();
  await Rubric.deleteOne({ _id: rubric._id });
  assert.equal((await call(createApp({ llm }), "POST", `/api/submissions/${submission.id}/reviews`)).status, 404);
  assert.equal(llm.callCount, 0);
  const { submission: s2 } = await seed();
  for (const reply of [new Error("down"), " ", "Criterion: Functionality only"]) {
    assert.equal((await call(createApp({ llm: fake(reply) }), "POST", `/api/submissions/${s2.id}/reviews`)).status, 502);
  }
  assert.equal(await Review.countDocuments(), 0);
});

test("approve: final text saved separately, submission reviewed; approve twice -> 409", async () => {
  const { submission } = await seed();
  const app = createApp({ llm: fake(goodDraft) });
  const draft = (await call(app, "POST", `/api/submissions/${submission.id}/reviews`)).body;
  const r = await call(app, "PATCH", `/api/reviews/${draft._id}/approve`, { finalFeedback: "Instructor-approved feedback" });
  assert.equal(r.status, 200);
  assert.equal(r.body.status, "approved");
  assert.equal(r.body.finalFeedback, "Instructor-approved feedback");
  assert.equal(r.body.draftFeedback, goodDraft);
  assert.equal((await Submission.findById(submission.id)).status, "reviewed");
  assert.equal((await call(app, "PATCH", `/api/reviews/${draft._id}/approve`, { finalFeedback: "again" })).status, 409);
  assert.equal((await Review.findById(draft._id)).finalFeedback, "Instructor-approved feedback");
});

test("approve: validation and missing review; bonus second draft cannot overwrite the approved one", async () => {
  const { submission } = await seed();
  const app = createApp({ llm: fake(goodDraft, goodDraft) });
  const first = (await call(app, "POST", `/api/submissions/${submission.id}/reviews`)).body;
  assert.equal((await call(app, "PATCH", `/api/reviews/${first._id}/approve`, { finalFeedback: "  " })).status, 400);
  assert.equal((await call(app, "PATCH", `/api/reviews/bad/approve`, { finalFeedback: "x" })).status, 400);
  assert.equal((await call(app, "PATCH", `/api/reviews/${MISSING}/approve`, { finalFeedback: "x" })).status, 404);
  await call(app, "PATCH", `/api/reviews/${first._id}/approve`, { finalFeedback: "Final A" });
  const second = await call(app, "POST", `/api/submissions/${submission.id}/reviews`);
  assert.equal(second.status, 201);
  assert.equal(second.body.status, "draft");
  assert.equal((await call(app, "PATCH", `/api/reviews/${second.body._id}/approve`, { finalFeedback: "Final B" })).status, 409);
  const all = (await call(app, "GET", `/api/submissions/${submission.id}/reviews`)).body;
  assert.deepEqual(all.map((r) => r.status).sort(), ["approved", "draft"]);
  assert.equal(all.find((r) => r.status === "approved").finalFeedback, "Final A");
  assert.equal((await call(app, "GET", `/api/submissions/${MISSING}/reviews`)).status, 404);
});
