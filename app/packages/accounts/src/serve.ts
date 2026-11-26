/** Production entry point. Bind behind an HTTPS reverse proxy for classroom use. */
import { createReadStream } from "node:fs";
import { stat, realpath } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { accountHandler } from "./accounts.ts";

const build = fileURLToPath(new URL("../../client/dist", import.meta.url));
const root = await realpath(build);
const dbFile = resolve(fileURLToPath(new URL("../../../", import.meta.url)), process.env.TTT_ACCOUNT_DB || ".local/accounts.sqlite");
if (dbFile === root || dbFile.startsWith(root + sep)) throw new Error("Keep the account database outside the published build.");

const accounts = accountHandler(process.env, dbFile);
const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff",
};
const port = Number(process.env.PORT ?? 5208);
const server = createServer((req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  void accounts(req, res, () => {
    void (async () => {
      try {
        if (req.method !== "GET" && req.method !== "HEAD") {
          res.writeHead(405).end();
          return;
        }
        const route = decodeURIComponent(new URL(req.url ?? "/", "http://local.invalid").pathname);
        if (route === "/api/helper/status") {
          res.writeHead(200, { "Content-Type": "application/json" }).end('{"enabled":false}');
          return;
        }
        const file = await realpath(resolve(root, "." + (route === "/" ? "/index.html" : route)));
        if (!file.startsWith(root + sep) || file === dbFile || !mime[extname(file)]) {
          res.writeHead(404).end();
          return;
        }
        const entry = await stat(file);
        if (!entry.isFile()) { res.writeHead(404).end(); return; }
        res.writeHead(200, {
          "Content-Type": mime[extname(file)]!,
          "Content-Length": entry.size,
          "Cache-Control": route.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
        });
        if (req.method === "HEAD") res.end();
        else createReadStream(file).on("error", () => res.destroy()).pipe(res);
      } catch {
        if (!res.headersSent) res.writeHead(404).end();
        else res.destroy();
      }
    })();
  }).catch(() => {
    if (!res.headersSent) res.writeHead(400).end();
    else res.destroy();
  });
});
server.listen(port, process.env.HOST ?? "127.0.0.1", () => console.log(`Helix Station listening on port ${port}`));
