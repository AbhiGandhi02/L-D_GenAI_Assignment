import { connectDB } from "../../shared/db.js";
import { startServer } from "../../shared/http.js";
import { createChatModel } from "../../shared/model.js";
import { createApp } from "./app.js";

await connectDB("week2_interview_prep");
startServer(createApp({ llm: createChatModel() }), "Interview prep", 4002);
