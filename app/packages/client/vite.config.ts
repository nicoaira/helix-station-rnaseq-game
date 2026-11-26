import { defineConfig, loadEnv, type Plugin } from "vite";
import { resolve } from "node:path";
import { accountHandler } from "../accounts/src/accounts.ts";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { helperPlugin } from "../helper/src/vite-plugin.ts";

function accountsPlugin(): Plugin {
  return {
    name: "ttt-accounts",
    configureServer(server) {
      const app = resolve(server.config.root, "../..");
      const env = loadEnv(server.config.mode, app, "TTT_");
      server.middlewares.use(accountHandler(env, resolve(app, env.TTT_ACCOUNT_DB || ".local/accounts.sqlite")));
    },
    configurePreviewServer(server) {
      const app = resolve(server.config.root, "../..");
      const env = loadEnv(server.config.mode, app, "TTT_");
      server.middlewares.use(accountHandler(env, resolve(app, env.TTT_ACCOUNT_DB || ".local/accounts.sqlite")));
    },
  };
}

export default defineConfig(({ mode }) => ({
  // helperPlugin: optional LLM helper bot served by the dev/preview server (settings: app/.env, ADR-0008)
  plugins: [react(), ...(mode === "cloudflare" ? [cloudflare()] : [accountsPlugin(), helperPlugin()])],
  base: mode === "cloudflare" ? "/" : "./",
  server: { port: 5173, strictPort: false, fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.local/**", "**/*.sqlite*"] } },
  build: { chunkSizeWarningLimit: 4000, sourcemap: false },
}));
