import { z } from "zod";
import Review, { MAX_FEEDBACK } from "../models/Review.js";
import Submission from "../models/Submission.js";
import { HttpError, idParam, parse, text } from "../../../shared/http.js";

const approveSchema = z.object({ finalFeedback: text(MAX_FEEDBACK) });

/** PATCH /api/reviews/:id/approve: the explicit human state transition draft -> approved. */
export async function approveReview(req, res) {
  const id = idParam(req);
  const { finalFeedback } = parse(approveSchema, req.body);

  let review;
  try {
    // Conditional update: only a draft can be approved, so two clicks cannot both succeed.
    review = await Review.findOneAndUpdate(
      { _id: id, status: "draft" },
      { $set: { status: "approved", finalFeedback, approvedAt: new Date() } },
      { new: true, runValidators: true },
    );
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, "This submission already has an approved review.");
    throw error;
  }
  if (!review) {
    if (await Review.exists({ _id: id })) throw new HttpError(409, "This review is already approved.");
    throw new HttpError(404, "Review not found");
  }
  await Submission.updateOne({ _id: review.submissionId }, { $set: { status: "reviewed" } });
  res.json(review);
}
