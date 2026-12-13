import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  cacheDir: ".vite", // one cache per client, so several clients can run at once
  server: { port: 5102, strictPort: true, proxy: { "/api": "http://localhost:4002" } },
});
