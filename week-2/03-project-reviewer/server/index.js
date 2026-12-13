import { connectDB } from "../../shared/db.js";
import { startServer } from "../../shared/http.js";
import { createChatModel } from "../../shared/model.js";
import { createApp } from "./app.js";
import Review from "./models/Review.js";

await connectDB("week2_project_reviewer");
await Review.syncIndexes(); // make sure the one-approved-review index exists
startServer(createApp({ llm: createChatModel() }), "Project reviewer", 4003);
