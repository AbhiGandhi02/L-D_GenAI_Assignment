import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    // A plain string reference to Conversation._id. MongoDB does not enforce it as a foreign key.
    conversationId: { type: String, required: true, ref: "Conversation" },
    role: { type: String, required: true, enum: ["user", "assistant"] },
    content: { type: String, required: true },
  },
  { timestamps: true, versionKey: false },
);

// Fetch one conversation in order; _id breaks ties when two messages share a timestamp.
schema.index({ conversationId: 1, createdAt: 1, _id: 1 });

export default mongoose.models.Message || mongoose.model("Message", schema);
