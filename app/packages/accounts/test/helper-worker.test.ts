import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { expect, test, vi } from "vitest";
import { base64url } from "jose";
import type { AccountParam, AccountStore } from "../src/core";
import { reserveHelperQuestion } from "../src/helper-quota";
import { helperRequest } from "../src/helper-worker";

const origin = "https://stage.example.test";
const env = { TTT_PUBLIC_URL: origin, ANTHROPIC_API_KEY: "test" };

function fixture(db: DatabaseSync): AccountStore {
  for (const file of ["0001_accounts.sql", "0002_helper_quota.sql"]) {
    db.exec(readFileSync(new URL("../migrations/" + file, import.meta.url), "utf8"));
  }
  return {
    async first<T>(sql: string, ...params: AccountParam[]) { return db.prepare(sql).get(...params) as T | undefined; },
    async all<T>(sql: string, ...params: AccountParam[]) { return db.prepare(sql).all(...params) as T[]; },
    async run(sql, ...params) { return Number(db.prepare(sql).run(...params).changes); },
  };
}

test("hosted K-mer validates request and session before forwarding a question", async () => {
  const sqlite = new DatabaseSync(":memory:");
  try {
    const db = fixture(sqlite);
    const token = "test-session";
    const hash = base64url.encode(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))));
    await db.run("INSERT INTO accounts(id,email) VALUES (?,?)", "student-id", "student@example.test");
    await db.run("INSERT INTO sessions VALUES (?,?,?)", hash, "student-id", Math.floor(Date.now() / 1000) + 300);

    const ask = vi.fn(async () => ({ ok: true as const, answer: "A hint", lookups: 0, usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }));
    function question(input: unknown, options: { cookie?: boolean; origin?: string } = {}) {
      return helperRequest(new Request(origin + "/api/helper/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json", Origin: options.origin ?? origin,
          ...(options.cookie === false ? {} : { Cookie: "ttt_session=" + token }),
        },
        body: JSON.stringify(input),
      }), env, db, () => ({ ask }));
    }
    expect((await question({ question: "What should I check?" }, { cookie: false })).status).toBe(401);
    expect((await question({ question: "What should I check?" }, { origin: "https://other.example.test" })).status).toBe(403);
    expect((await question({ question: ["a question"] })).status).toBe(400);
    expect(ask).not.toHaveBeenCalled();
    expect(await (await question({ question: "What should I check?", email: "student@example.test" })).json()).toEqual({ answer: "A hint" });
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ question: "What should I check?" }), "student-id");
    expect(ask.mock.calls[0]).not.toEqual(expect.arrayContaining([expect.objectContaining({ email: expect.anything() })]));
    expect((await question({ question: "What next?" })).status).toBe(429);
    expect(ask).toHaveBeenCalledTimes(1);
  } finally { sqlite.close(); }
});

test("quota counts across accounts and expires", async () => {
  const sqlite = new DatabaseSync(":memory:");
  try {
    const db = fixture(sqlite);
    for (let i = 0; i < 5; i++) expect(await reserveHelperQuestion(db, "one", 100_000 + i * 4, 6)).toBe(true);
    expect(await reserveHelperQuestion(db, "one", 100_030, 6)).toBe(false);
    expect(await reserveHelperQuestion(db, "two", 100_030, 6)).toBe(true);
    expect(await reserveHelperQuestion(db, "three", 100_030, 6)).toBe(false);
    expect(await reserveHelperQuestion(db, "three", 200_000, 6)).toBe(true);
    expect(await db.all("SELECT account FROM helper_quota")).toEqual([{ account: "three" }]);
  } finally { sqlite.close(); }
});
