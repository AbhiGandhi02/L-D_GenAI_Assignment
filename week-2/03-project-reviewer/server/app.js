import { createJsonApp } from "../../shared/http.js";
import { apiRoutes } from "./routes/index.js";

/** deps: { llm }. The AI only drafts; approval is a separate, deterministic state change. */
export function createApp(deps) {
  return createJsonApp((app) => app.use("/api", apiRoutes(deps)));
}
