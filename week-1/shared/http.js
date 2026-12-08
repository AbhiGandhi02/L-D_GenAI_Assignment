import express from "express";
import { z } from "zod";

/** A failed upstream call whose message is safe to show to clients. */
export class UpstreamError extends Error {}

export const requiredText = (max = 5000) => z.string().trim().min(1, "must not be blank").max(max);

export const promptSchema = z.object({ prompt: requiredText() });

/**
 * Build an Express app with one POST endpoint.
 *   invalid body            -> 400 (handler is never called, so no paid model call)
 *   handler throws / blank  -> 502
 *   otherwise               -> 200 { response }
 */
export function createTextApp({ path, schema, handler }) {
  const app = express();
  app.use(express.json());

  app.post(path, async (req, res) => {
    const input = schema.safeParse(req.body ?? {});
    if (!input.success) {
      return res.status(400).json({
        error: "Invalid request",
        details: input.error.issues.map((issue) => ({
          field: issue.path.join(".") || "body",
          message: issue.message,
        })),
      });
    }

    try {
      const response = (await handler(input.data))?.trim();
      if (!response) throw new Error("Model returned an empty answer");
      return res.json({ response });
    } catch (error) {
      console.error(`[${path}] upstream failure:`, error.message);
      const message = error instanceof UpstreamError ? error.message : "The AI service failed. Please try again.";
      return res.status(502).json({ error: message });
    }
  });

  // Malformed or oversized JSON arrives here with its own 4xx status.
  app.use((error, _req, res, _next) => {
    const status = error.status >= 400 && error.status < 500 ? error.status : 500;
    res.status(status).json({ error: status === 500 ? "Internal server error" : "Invalid JSON body" });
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
