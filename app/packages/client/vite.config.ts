import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { helperPlugin } from "../helper/src/vite-plugin.ts";

export default defineConfig({
  // helperPlugin: optional LLM helper bot served by the dev/preview server (settings: app/.env, ADR-0008)
  plugins: [react(), helperPlugin()],
  base: "./",
  server: { port: 5173, strictPort: false },
  build: { chunkSizeWarningLimit: 4000, sourcemap: false },
});
