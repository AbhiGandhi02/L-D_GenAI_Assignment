import express from "express";
import { z } from "zod";

/** An error whose status and message are safe to send to the client. */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// Course rule: IDs are 1-100 letters, digits, hyphens or underscores. A UUID fits.
export const conversationId = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/, "must be 1-100 letters, digits, hyphens or underscores");
export const chatSchema = z.object({
  conversationId,
  prompt: z.string().trim().min(1, "must not be blank").max(4000, "must be at most 4000 characters"),
});

export function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  throw new HttpError(400, "Invalid request", result.error.issues.map((i) => ({ field: i.path.join(".") || "body", message: i.message })));
}

export const idParam = (req) => parse(z.object({ id: conversationId }), req.params).id;

export function createJsonApp(mount) {
  const app = express();
  app.use(express.json({ limit: "50kb" }));
  mount(app);
  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((error, _req, res, _next) => {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ error: error.message, ...(error.details && { details: error.details }) });
    }
    if (error.type === "entity.parse.failed" || error.type === "entity.too.large") {
      return res.status(error.status).json({ error: "Invalid JSON body" });
    }
    console.error("[server] database/server error:", error.name, error.message?.slice(0, 200));
    return res.status(500).json({ error: "A database or server error occurred. The message was not saved." });
  });
  return app;
}

export function startServer(app, name, defaultPort) {
  const port = Number(process.env.PORT) || defaultPort;
  app.listen(port, (error) => {
    if (error) throw error;
    console.log(`${name} running on http://localhost:${port}`);
  });
}
