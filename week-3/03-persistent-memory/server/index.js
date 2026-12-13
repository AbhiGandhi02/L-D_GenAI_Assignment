import mongoose from "mongoose";
import { requireEnv } from "../../shared/env.js";
import { startServer } from "../../shared/http.js";
import { createChatModel } from "../../shared/model.js";
import Conversation from "./models/Conversation.js";
import Message from "./models/Message.js";
import { createApp } from "./app.js";

mongoose.set("bufferTimeoutMS", 5000); // fail fast (HTTP 500) if the database is unreachable
await mongoose.connect(requireEnv("MONGO_URI"), { dbName: process.env.MONGO_DB || "week3_tutor", serverSelectionTimeoutMS: 8000 });
await Promise.all([Conversation.syncIndexes(), Message.syncIndexes()]);
console.log("MongoDB connected:", mongoose.connection.name);
startServer(createApp({ llm: createChatModel() }), "Coding tutor (MongoDB memory)", 4103);
