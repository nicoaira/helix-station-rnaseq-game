import { accountRequest, type AccountEnv, type AccountParam, type AccountStore } from "./core.ts";

interface D1Statement {
  bind(...params: AccountParam[]): D1Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
interface Env extends AccountEnv {
  ACCOUNTS: { prepare(sql: string): D1Statement };
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/account/")) {
      const database: AccountStore = {
        async first<T>(sql: string, ...params: AccountParam[]) {
          return (await env.ACCOUNTS.prepare(sql).bind(...params).first<T>()) ?? undefined;
        },
        async all<T>(sql: string, ...params: AccountParam[]) {
          return (await env.ACCOUNTS.prepare(sql).bind(...params).all<T>()).results;
        },
        async run(sql, ...params) {
          return (await env.ACCOUNTS.prepare(sql).bind(...params).run()).meta.changes;
        },
      };
      return accountRequest(request, env, () => database);
    }
    if (url.pathname === "/api/helper/status") return Response.json({ enabled: false });
    if (url.pathname.startsWith("/api/")) return new Response(null, { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
