import { createJsonApp } from "../../shared/http.js";
import { practiceRoutes, profileRoutes } from "./routes/index.js";

/** deps: { llm }. Each AI call receives the saved profile explicitly; the model keeps no state. */
export function createApp(deps) {
  return createJsonApp((app) => {
    app.use("/api/profiles", profileRoutes());
    app.use("/api/practice", practiceRoutes(deps));
  });
}
