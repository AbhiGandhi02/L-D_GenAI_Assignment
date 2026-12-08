import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// Resolve .env from week-1/ so the servers work from any current directory.
dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });

/** Return a required setting, failing at startup without ever printing its value. */
export function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value || value.startsWith("your-")) {
    throw new Error(`Missing ${name}. Copy .env.example to .env and set it.`);
  }
  return value;
}
