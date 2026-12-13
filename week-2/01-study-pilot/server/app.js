import { createJsonApp } from "../../shared/http.js";
import goals from "./routes/goals.js";
import { plansRouter } from "./routes/plans.js";

/** deps: { llm, now? }. The model client is injected so tests can use a fake. */
export function createApp(deps) {
  return createJsonApp((app) => {
    app.use("/api/goals", goals);
    app.use("/api/plans", plansRouter(deps));
  });
}
