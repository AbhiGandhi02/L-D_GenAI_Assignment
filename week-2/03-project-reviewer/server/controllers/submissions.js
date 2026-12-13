import { z } from "zod";
import Rubric from "../models/Rubric.js";
import Submission, { LIMITS } from "../models/Submission.js";
import Review from "../models/Review.js";
import { draftReview } from "../services/reviewer.service.js";
import { HttpError, idParam, objectId, parse, text } from "../../../shared/http.js";

const submissionSchema = z.object({
  rubricId: objectId,
  projectName: text(120),
  summary: text(LIMITS.summary),
  codeExcerpt: z.string().max(LIMITS.codeExcerpt, `must be at most ${LIMITS.codeExcerpt} characters`).default(""),
});

async function findSubmission(id) {
  const submission = await Submission.findById(id).lean();
  if (!submission) throw new HttpError(404, "Submission not found");
  return submission;
}

export async function createSubmission(req, res) {
  const input = parse(submissionSchema, req.body);
  if (!(await Rubric.exists({ _id: input.rubricId }))) throw new HttpError(404, "Rubric not found");
  res.status(201).json(await Submission.create(input));
}

export async function listSubmissions(_req, res) {
  res.json(await Submission.find().populate("rubricId", "title").sort({ createdAt: -1 }).lean());
}

export async function listReviews(req, res) {
  const submission = await findSubmission(idParam(req));
  res.json(await Review.find({ submissionId: submission._id }).sort({ createdAt: -1, _id: -1 }).lean());
}

export function createReviewGenerator({ llm }) {
  /** POST /api/submissions/:id/reviews: always a new draft; never touches an approved review. */
  return async function generateReview(req, res) {
    const submission = await findSubmission(idParam(req));
    const rubric = await Rubric.findById(submission.rubricId).lean();
    if (!rubric) throw new HttpError(404, "The submission's rubric no longer exists");
    const draftFeedback = await draftReview(llm, rubric, submission); // 502 -> nothing saved
    res.status(201).json(await Review.create({ submissionId: submission._id, draftFeedback, status: "draft" }));
  };
}
