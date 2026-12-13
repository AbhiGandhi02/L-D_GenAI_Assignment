import mongoose from "mongoose";

// _id is the client's string conversation ID (e.g. a UUID), not an ObjectId.
const schema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true, maxlength: 100 },
  },
  { timestamps: true, versionKey: false },
);

schema.index({ updatedAt: -1 });

export default mongoose.models.Conversation || mongoose.model("Conversation", schema);
