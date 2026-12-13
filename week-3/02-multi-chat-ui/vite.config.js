import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Talks to the Map-backed tutor from 01 (npm run server:01).
export default defineConfig({
  plugins: [react()],
  cacheDir: ".vite", // one cache per client, so several clients can run at once
  server: { port: 5201, strictPort: true, proxy: { "/api": "http://localhost:4101" } },
});
