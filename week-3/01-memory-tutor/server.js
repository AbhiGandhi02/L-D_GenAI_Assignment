import { startServer } from "../shared/http.js";
import { createChatModel } from "../shared/model.js";
import { createMemory } from "./memory/index.js";
import { createApp } from "./app.js";

// MEMORY_MODE=stateless | array | map (default). Each stage can be run and compared.
const mode = process.env.MEMORY_MODE || "map";
if (!createMemory[mode]) throw new Error(`MEMORY_MODE must be one of ${Object.keys(createMemory).join(", ")}`);

startServer(createApp({ llm: createChatModel(), memory: createMemory[mode]() }), `Coding tutor (${mode} memory)`, 4101);
