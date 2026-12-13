import mongoose from "mongoose";

export const MAX_FEEDBACK = 20_000;

const schema = new mongoose.Schema(
  {
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Submission", required: true, index: true },
    draftFeedback: { type: String, required: true, maxlength: MAX_FEEDBACK }, // AI output, never edited
    finalFeedback: { type: String, maxlength: MAX_FEEDBACK }, // set only by an explicit instructor approval
    status: { type: String, enum: ["draft", "approved"], default: "draft" },
    approvedAt: Date,
  },
  { timestamps: true },
);

// At most one approved review per submission, enforced by the database even under concurrent requests.
schema.index({ submissionId: 1 }, { unique: true, partialFilterExpression: { status: "approved" }, name: "one_approved_per_submission" });

export default mongoose.models.Review || mongoose.model("Review", schema);
