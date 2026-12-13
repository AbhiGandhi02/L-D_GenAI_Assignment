import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Talks to the MongoDB-backed tutor (npm run server:03).
export default defineConfig({
  plugins: [react()],
  cacheDir: ".vite", // one cache per client, so several clients can run at once
  server: { port: 5203, strictPort: true, proxy: { "/api": "http://localhost:4103" } },
});
