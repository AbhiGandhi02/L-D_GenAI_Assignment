import mongoose from "mongoose";

export const LIMITS = { summary: 5000, codeExcerpt: 20_000 };

const schema = new mongoose.Schema(
  {
    rubricId: { type: mongoose.Schema.Types.ObjectId, ref: "Rubric", required: true },
    projectName: { type: String, required: true, trim: true, maxlength: 120 },
    summary: { type: String, required: true, maxlength: LIMITS.summary },
    codeExcerpt: { type: String, default: "", maxlength: LIMITS.codeExcerpt },
    // pending until an instructor approves a review
    status: { type: String, enum: ["pending", "reviewed"], default: "pending" },
  },
  { timestamps: true },
);

export default mongoose.models.Submission || mongoose.model("Submission", schema);
