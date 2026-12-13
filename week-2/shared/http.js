import express from "express";
import mongoose from "mongoose";
import { z } from "zod";

/** An error whose status and message are safe to send to the client. */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const objectId = z.string().trim().refine((v) => mongoose.isValidObjectId(v) && /^[a-f\d]{24}$/i.test(v), "must be a valid ID");
export const text = (max) => z.string().trim().min(1, "must not be blank").max(max, `must be at most ${max} characters`);

/** Validate deterministic input before any database or model call. Throws 400. */
export function parse(schema, data) {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  throw new HttpError(
    400,
    "Invalid request",
    result.error.issues.map((issue) => ({ field: issue.path.join(".") || "body", message: issue.message })),
  );
}

export function idParam(req) {
  return parse(z.object({ id: objectId }), req.params).id;
}

/** Express app with JSON parsing and shared 404 / error handling around the given routes. */
export function createJsonApp(mount) {
  const app = express();
  app.use(express.json({ limit: "200kb" }));
  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  mount(app);
  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
  app.use(errorHandler);
  return app;
}

// Express 5 forwards rejected promises from async handlers here.
function errorHandler(error, _req, res, _next) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message, ...(error.details && { details: error.details }) });
  }
  if (error.type === "entity.parse.failed" || error.type === "entity.too.large") {
    return res.status(error.status).json({ error: "Invalid JSON body" });
  }
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ error: error.message });
  }
  // Anything else is a database or server fault: log the type only, never leak details.
  console.error("[server] database/server error:", error.name, error.message?.slice(0, 200));
  return res.status(500).json({ error: "A database or server error occurred. Nothing was confirmed." });
}

export function startServer(app, name, defaultPort) {
  const port = Number(process.env.PORT) || defaultPort;
  app.listen(port, (error) => {
    if (error) throw error;
    console.log(`${name} API running on http://localhost:${port}`);
  });
}
