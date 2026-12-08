import { startServer } from "../shared/http.js";
import { createChatModel, createSearchTool } from "../shared/model.js";
import { createApp } from "./app.js";

startServer(createApp({ llm: createChatModel(), searchTool: createSearchTool() }), "Career research assistant", 3003);
