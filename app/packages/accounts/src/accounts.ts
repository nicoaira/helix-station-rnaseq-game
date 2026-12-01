/** Node adapter for local development and the standalone classroom server. */
import { mkdirSync, readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Readable } from "node:stream";
import { accountRequest, type AccountEnv, type AccountParam, type AccountStore } from "./core.ts";

// Each file only creates missing tables, so they run at every start. K-mer's tables (0002, 0004) let the
// instructor panel show and set its limits here too; this server itself does not run K-mer.
const schema = ["0001_accounts.sql", "0002_helper_quota.sql", "0003_instructor_panel.sql", "0004_helper_limits.sql", "0005_checkpoint_jumps.sql"]
  .map((file) => new URL("../migrations/" + file, import.meta.url));

export function accountHandler(env: AccountEnv, dbFile: string) {
  let store: AccountStore | undefined;
  const getStore = () => {
    if (store) return store;
    if (dbFile !== ":memory:") mkdirSync(dirname(dbFile), { recursive: true, mode: 0o700 });
    const db = new DatabaseSync(dbFile);
    db.exec("PRAGMA foreign_keys = ON");
    for (const file of schema) db.exec(readFileSync(file, "utf8"));
    store = {
      async first<T>(sql: string, ...params: AccountParam[]) {
        return db.prepare(sql).get(...params) as T | undefined;
      },
      async all<T>(sql: string, ...params: AccountParam[]) {
        return db.prepare(sql).all(...params) as T[];
      },
      async run(sql, ...params) {
        return Number(db.prepare(sql).run(...params).changes);
      },
    };
    return store;
  };

  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = new URL(req.url ?? "/", "http://accounts.invalid");
    if (!url.pathname.startsWith("/api/account/")) return next();
    const requestHeaders = new Headers();
    for (let i = 0; i + 1 < req.rawHeaders.length; i += 2) requestHeaders.append(req.rawHeaders[i]!, req.rawHeaders[i + 1]!);
    const method = req.method ?? "GET";
    const init: RequestInit & { duplex?: "half" } = { method, headers: requestHeaders };
    if (method !== "GET" && method !== "HEAD") {
      init.body = Readable.toWeb(req) as ReadableStream<Uint8Array>;
      init.duplex = "half";
    }
    const result = await accountRequest(new Request(url, init), env, getStore);
    res.statusCode = result.status;
    result.headers.forEach((value, key) => {
      if (key !== "set-cookie") res.setHeader(key, value);
    });
    const cookies = result.headers.getSetCookie();
    if (cookies.length) res.setHeader("Set-Cookie", cookies);
    res.end(await result.text());
  };
}
