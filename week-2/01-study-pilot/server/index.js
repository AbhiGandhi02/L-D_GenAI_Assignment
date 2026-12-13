import { connectDB } from "../../shared/db.js";
import { startServer } from "../../shared/http.js";
import { createChatModel } from "../../shared/model.js";
import { createApp } from "./app.js";

await connectDB("week2_studypilot");
startServer(createApp({ llm: createChatModel() }), "StudyPilot", 4001);
