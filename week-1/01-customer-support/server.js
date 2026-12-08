import { GoogleGenAI } from "@google/genai";
import { requireEnv } from "../shared/env.js";
import { startServer } from "../shared/http.js";
import { createApp } from "./app.js";

const client = new GoogleGenAI({
  apiKey: requireEnv("GEMINI_API_KEY"),
  httpOptions: { timeout: 60_000 },
});

startServer(createApp({ client, model: requireEnv("GEMINI_MODEL") }), "Customer support assistant", 3001);
