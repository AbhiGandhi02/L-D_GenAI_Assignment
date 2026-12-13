import mongoose from "mongoose";

export const MAX_PLAN_LENGTH = 50_000;

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 500 },
  completed: { type: Boolean, default: false },
});

const schema = new mongoose.Schema(
  {
    goalId: { type: mongoose.Schema.Types.ObjectId, ref: "StudyGoal", required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    generatedPlan: { type: String, default: "", maxlength: MAX_PLAN_LENGTH },
    source: { type: String, enum: ["manual", "ai"], default: "manual" },
    // Bonus: the preview a confirmed AI plan came from. Unique, so one preview saves at most one plan.
    previewId: { type: String, unique: true, sparse: true },
    tasks: [taskSchema],
  },
  { timestamps: true },
);

export default mongoose.models.StudyPlan || mongoose.model("StudyPlan", schema);
