/**
 * Serves the helper bot from the Vite dev and preview servers (ADR-0008), so
 * `pnpm dev` or `pnpm preview` on the instructor's computer is all a class
 * needs. Settings come from app/.env (see app/.env.example); the API key
 * never reaches the browser.
 *
 *   GET  /api/helper/status  -> { enabled, name, model }
 *   POST /api/helper/ask     -> { answer } | { error }
 */
import { existsSync, readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import type { Plugin } from "vite";
import { DocIndex, type DocChunk } from "./docs.ts";
import { configFromEnv, Helper, type AskRequest, type StationInfo } from "./helper.ts";

const MAX_BODY = 20_000;

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk: Buffer) => {
      data += chunk.toString("utf8");
      if (data.length > MAX_BODY) {
        reject(new Error("body too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

export function helperPlugin(): Plugin {
  let helper: Helper | null = null;
  const build = (root: string): Helper => {
    const app = path.resolve(root, "../..");
    const dir = path.resolve(root, "../helper");
    const envFile = path.join(app, ".env");
    const config = configFromEnv(existsSync(envFile) ? readFileSync(envFile, "utf8") : "", process.env);
    const read = (f: string, fallback: string) => (existsSync(path.join(dir, f)) ? readFileSync(path.join(dir, f), "utf8") : fallback);
    const docs = new DocIndex(JSON.parse(read("docs/index.json", "[]")) as DocChunk[]);
    const stations = JSON.parse(read("docs/stations.json", "{}")) as Record<string, StationInfo>;
    const h = new Helper(config, docs, stations, read("skill.md", ""));
    // never print the key; say where the switch is
    console.info(`  ➜  Helper bot: ${config.enabled ? `ON (${config.model}, effort ${config.effort}, ${docs.size} doc passages)` : "off"} — settings in app/.env (${envFile})`);
    return h;
  };
  const send = (res: ServerResponse, status: number, body: unknown) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(body));
  };
  const middleware = (root: string) => async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = (req.url ?? "").split("?")[0];
    if (!url?.startsWith("/api/helper/")) return next();
    helper ??= build(root);
    try {
      if (url === "/api/helper/status" && req.method === "GET") return send(res, 200, helper.status());
      if (url === "/api/helper/ask" && req.method === "POST") {
        const body = JSON.parse(await readBody(req)) as AskRequest;
        // one bucket per browser (random id kept in the tab) and address; no names, nothing stored
        const clientId = `${req.socket.remoteAddress ?? "?"}|${String(req.headers["x-helper-client"] ?? "").slice(0, 40)}`;
        const result = await helper.ask(body, clientId);
        if (result.ok) {
          console.info(`[helper] ${body.console ?? "-"}: ${result.lookups} lookup(s), in ${result.usage.input} (+${result.usage.cacheRead} cached), out ${result.usage.output} tokens`);
          return send(res, 200, { answer: result.answer });
        }
        return send(res, result.status, { error: result.error });
      }
      return send(res, 404, { error: "Not found" });
    } catch (e) {
      console.error("[helper]", e instanceof Error ? e.message : e);
      return send(res, 500, { error: "The helper bot had a problem. The manual and the hints still work." });
    }
  };
  return {
    name: "ttt-helper-bot",
    configureServer(server) {
      helper = build(server.config.root);
      server.middlewares.use(middleware(server.config.root));
    },
    configurePreviewServer(server) {
      helper = build(server.config.root);
      server.middlewares.use(middleware(server.config.root));
    },
  };
}
