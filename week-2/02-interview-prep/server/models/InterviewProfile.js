import mongoose from "mongoose";

export const LEVELS = ["Beginner", "Intermediate", "Advanced"];

const schema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, maxlength: 100 },
    experienceLevel: { type: String, required: true, enum: LEVELS },
    topics: {
      type: [{ type: String, trim: true, maxlength: 60 }],
      validate: { validator: (v) => v.length > 0 && v.every((t) => t.length > 0), message: "topics must be a nonempty list" },
    },
  },
  { timestamps: true },
);

export default mongoose.models.InterviewProfile || mongoose.model("InterviewProfile", schema);
