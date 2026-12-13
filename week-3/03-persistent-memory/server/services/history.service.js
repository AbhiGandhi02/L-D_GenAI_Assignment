import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

const CHRONOLOGICAL = { createdAt: 1, _id: 1 };

/** Only this conversation's messages, oldest first, reduced to the {role, content} the model needs. */
export async function getHistory(conversationId) {
  const docs = await Message.find({ conversationId }, { role: 1, content: 1 }).sort(CHRONOLOGICAL).lean();
  return docs.map(({ role, content }) => ({ role, content }));
}

/**
 * Persist one successful turn. Not atomic: (1) upsert the conversation (title set only on insert, so the
 * first prompt keeps the title; updatedAt moves every turn), then (2) insert both messages together.
 * If step 2 fails after step 1, the conversation exists with fewer messages and the caller returns 500.
 */
export async function saveTurn(conversationId, prompt, response) {
  await Conversation.updateOne(
    { _id: conversationId },
    { $setOnInsert: { title: prompt.trim().replace(/\s+/g, " ").slice(0, 100) } },
    { upsert: true },
  );
  // One ordered insert: the user message gets the smaller _id, so it sorts first on equal timestamps.
  const userId = new mongoose.Types.ObjectId();
  const assistantId = new mongoose.Types.ObjectId();
  await Message.insertMany([
    { _id: userId, conversationId, role: "user", content: prompt },
    { _id: assistantId, conversationId, role: "assistant", content: response },
  ]);
}

export async function listConversations() {
  const docs = await Conversation.find({}, { title: 1, updatedAt: 1 }).sort({ updatedAt: -1, _id: 1 }).lean();
  return docs.map((c) => ({ id: c._id, title: c.title, updatedAt: c.updatedAt.toISOString() }));
}

/** null when the conversation does not exist. */
export async function getConversationMessages(conversationId) {
  if (!(await Conversation.exists({ _id: conversationId }))) return null;
  return getHistory(conversationId);
}
