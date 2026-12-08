import { startServer } from "../shared/http.js";
import { createChatModel } from "../shared/model.js";
import { createApp } from "./app.js";

startServer(createApp({ llm: createChatModel() }), "University helpdesk", 3004);
