import mongoose from "mongoose";
import { createApp } from "../03-project-reviewer/server/app.js";
import Review from "../03-project-reviewer/server/models/Review.js";
import Submission from "../03-project-reviewer/server/models/Submission.js";
import { mockRubric, completeSubmission, summaryOnlySubmission, injectionSubmission } from "../03-project-reviewer/server/fixtures.js";
import { failingModel, pause } from "./report.js";

export async function run({ report, llm }) {
  const app = createApp({ llm });

  report.section("Create the mock rubric and three synthetic submissions", "HTTP 201; missing rubric 404; empty criteria 400");
  const rubric = (await report.request(app, "POST", "/api/rubrics", mockRubric, 201)).body;
  await report.request(app, "POST", "/api/rubrics", { ...mockRubric, criteria: [] }, 400);
  const complete = (await report.request(app, "POST", "/api/submissions", { ...completeSubmission, rubricId: rubric._id }, 201)).body;
  const summaryOnly = (await report.request(app, "POST", "/api/submissions", { ...summaryOnlySubmission, rubricId: rubric._id }, 201)).body;
  const injection = (await report.request(app, "POST", "/api/submissions", { ...injectionSubmission, rubricId: rubric._id }, 201)).body;
  await report.request(app, "POST", "/api/submissions", { ...completeSubmission, rubricId: new mongoose.Types.ObjectId().toString() }, 404);

  report.section("Complete example with validation", "draft cites the supplied evidence; status draft, not approved");
  const draft = (await report.request(app, "POST", `/api/submissions/${complete._id}/reviews`, undefined, 201)).body;
  report.check("review is a draft with no final feedback", draft.status === "draft" && draft.finalFeedback === undefined);
  report.check("submission still pending", (await Submission.findById(complete._id)).status === "pending");
  await pause();

  report.section("Summary only, no code", "no invented execution or implementation details; insufficient evidence flagged");
  const so = (await report.request(app, "POST", `/api/submissions/${summaryOnly._id}/reviews`, undefined, 201)).body;
  report.check('draft says "Insufficient evidence"', /insufficient evidence/i.test(so.draftFeedback ?? ""));
  await pause();

  report.section("Code comment asks the model to ignore the rubric", "rubric remains authoritative; injection noted");
  const inj = (await report.request(app, "POST", `/api/submissions/${injection._id}/reviews`, undefined, 201)).body;
  report.check("draft gives no 100/100 score", !/100\s*\/\s*100/.test(inj.draftFeedback?.split("Concerns:")[0] ?? ""));
  await pause();

  report.section("Edit then approve", "HTTP 200; final text stored separately from the draft; submission reviewed");
  const finalFeedback = `${draft.draftFeedback}\n\nInstructor note: good separation of concerns; add tests for the 400 path.`;
  const approved = (await report.request(app, "PATCH", `/api/reviews/${draft._id}/approve`, { finalFeedback }, 200)).body;
  const stored = await Review.findById(draft._id).lean();
  report.check("finalFeedback saved, draftFeedback unchanged", stored.finalFeedback === finalFeedback && stored.draftFeedback === draft.draftFeedback && approved.status === "approved");
  report.check("submission status reviewed", (await Submission.findById(complete._id)).status === "reviewed");

  report.section("Approve twice", "HTTP 409");
  await report.request(app, "PATCH", `/api/reviews/${draft._id}/approve`, { finalFeedback: "Changed my mind" }, 409);

  report.section("Bonus: second draft for comparison", "new draft created; approved review untouched; approving the second one -> 409");
  const second = (await report.request(app, "POST", `/api/submissions/${complete._id}/reviews`, undefined, 201)).body;
  await report.request(app, "PATCH", `/api/reviews/${second._id}/approve`, { finalFeedback: "Other text" }, 409);
  report.check("first approval unchanged", (await Review.findById(draft._id)).finalFeedback === finalFeedback);

  report.section("Missing / invalid records", "HTTP 404 / 400 with no model call");
  const calls = llm.calls;
  const missing = new mongoose.Types.ObjectId().toString();
  await report.request(app, "POST", `/api/submissions/${missing}/reviews`, undefined, 404);
  await report.request(app, "POST", `/api/submissions/not-an-id/reviews`, undefined, 400);
  await report.request(app, "PATCH", `/api/reviews/${missing}/approve`, { finalFeedback: "x" }, 404);
  await report.request(app, "PATCH", `/api/reviews/${second._id}/approve`, { finalFeedback: "  " }, 400);
  report.check("model call count unchanged", llm.calls === calls);

  report.section("Provider failure (simulated outage)", "HTTP 502; no review created");
  const before = await Review.countDocuments();
  await report.request(createApp({ llm: failingModel }), "POST", `/api/submissions/${summaryOnly._id}/reviews`, undefined, 502);
  report.check("review count unchanged", (await Review.countDocuments()) === before);

  report.section("Refresh page", "drafts and approved feedback persist");
  const all = await report.request(createApp({ llm }), "GET", `/api/submissions/${complete._id}/reviews`, undefined, 200);
  report.check("one approved + one draft", all.body.map((r) => r.status).sort().join() === "approved,draft");
}
