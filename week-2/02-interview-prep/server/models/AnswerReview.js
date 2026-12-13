import mongoose from "mongoose";

export const RUBRICS = ["conceptual", "coding"];

const schema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true, index: true },
    question: { type: String, required: true, maxlength: 1000 },
    answer: { type: String, required: true, maxlength: 8000 },
    rubric: { type: String, enum: RUBRICS, default: "conceptual" },
    feedback: { type: String, required: true, maxlength: 20_000 },
  },
  { timestamps: true },
);

export default mongoose.models.AnswerReview || mongoose.model("AnswerReview", schema);
