import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { expect, test, vi } from "vitest";
import { base64url } from "jose";
import type { AccountParam, AccountStore } from "../src/core";
import { helperLimits, helperUsage, reserveHelperQuestion, resetHelperCount, setHelperLimits } from "../src/helper-quota";
import { helperRequest } from "../src/helper-worker";

const origin = "https://stage.example.test";
const env = { TTT_PUBLIC_URL: origin, ANTHROPIC_API_KEY: "test", TTT_ADMIN_EMAIL: "Teacher@example.test", HELPER_MAX_PER_STUDENT_PER_HOUR: "1" };
const limits = (perHour: number, perDay: number) => ({ perHour, perDay });

function fixture(db: DatabaseSync, files = ["0001_accounts.sql", "0002_helper_quota.sql", "0004_helper_limits.sql"]): AccountStore {
  for (const file of files) {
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
    const signIn = async (id: string, email: string) => {
      const token = id + "-session";
      const hash = base64url.encode(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))));
      await db.run("INSERT INTO accounts(id,email) VALUES (?,?)", id, email);
      await db.run("INSERT INTO sessions VALUES (?,?,?)", hash, id, Math.floor(Date.now() / 1000) + 300);
      return token;
    };
    const student = await signIn("student-id", "student@example.test");

    const ask = vi.fn(async () => ({ ok: true as const, answer: "A hint", lookups: 0, usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }));
    function question(input: unknown, options: { cookie?: boolean; origin?: string; token?: string } = {}) {
      return helperRequest(new Request(origin + "/api/helper/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json", Origin: options.origin ?? origin,
          ...(options.cookie === false ? {} : { Cookie: "ttt_session=" + (options.token ?? student) }),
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
    const refused = await question({ question: "What next?" }); // the deployment's default here: 1 question an hour
    expect(refused.status).toBe(429);
    expect((await refused.json()).error).toContain("ask the Director to reset your count");
    expect(ask).toHaveBeenCalledTimes(1);

    // the instructor has no limit, and their questions are not counted (instructor's notes part 4, ADR-0027)
    const teacher = await signIn("teacher-id", "teacher@example.test"); // TTT_ADMIN_EMAIL, compared without case
    for (let i = 0; i < 4; i++) expect((await question({ question: `Question ${i}` }, { token: teacher })).status).toBe(200);
    expect(ask).toHaveBeenCalledTimes(5);
    expect(await db.all("SELECT account FROM helper_quota")).toEqual([{ account: "student-id" }]);

    // the hosted route forwards content page IDs and discards extra fields
    expect((await question({
      question: "What does Dr. Vega mean?", page: "seq:docking_vega/3", passed: ["seq:docking_vega/1", "seq:docking_vega/2"],
      picks: { "seq:docking_vega/5": [1] }, nickname: "Zoë", email: "student@example.test", text: "pasted page text",
    }, { token: teacher })).status).toBe(200);
    const forwarded = (ask.mock.calls.at(-1) as unknown[])[0] as Record<string, unknown>;
    expect(forwarded).toMatchObject({ page: "seq:docking_vega/3", passed: ["seq:docking_vega/1", "seq:docking_vega/2"] });
    expect(forwarded).not.toHaveProperty("picks");
    expect(JSON.stringify(forwarded)).not.toMatch(/Zoë|example\.test|pasted page text/);
  } finally { sqlite.close(); }
});

test("quota counts across accounts, says which limit refused, and expires", async () => {
  const sqlite = new DatabaseSync(":memory:");
  try {
    const db = fixture(sqlite);
    for (let i = 0; i < 5; i++) expect(await reserveHelperQuestion(db, "one", 100_000 + i * 4, limits(5, 6))).toBeNull();
    expect(await reserveHelperQuestion(db, "one", 100_030, limits(5, 6))).toBe("student");
    expect(await reserveHelperQuestion(db, "two", 100_030, limits(5, 6))).toBeNull();
    expect(await reserveHelperQuestion(db, "two", 100_031, limits(5, 7))).toBe("wait"); // a second question within 3 s
    expect(await reserveHelperQuestion(db, "three", 100_030, limits(5, 6))).toBe("class");
    expect(await reserveHelperQuestion(db, "three", 200_000, limits(5, 6))).toBeNull();
    expect(await db.all("SELECT account FROM helper_quota")).toEqual([{ account: "three" }]);
  } finally { sqlite.close(); }
});

test("the instructor's limits replace the deployment's, and a reset sets a count back to 0 (ADR-0027)", async () => {
  const sqlite = new DatabaseSync(":memory:");
  try {
    const db = fixture(sqlite);
    expect(await helperLimits(db, {})).toEqual(limits(30, 600));
    expect(await helperLimits(db, { HELPER_MAX_PER_STUDENT_PER_HOUR: "12", HELPER_MAX_PER_DAY: "100" })).toEqual(limits(12, 100));
    expect(await helperLimits(db, { HELPER_MAX_PER_STUDENT_PER_HOUR: "0", HELPER_MAX_PER_DAY: "lots" })).toEqual(limits(30, 600));
    await setHelperLimits(db, limits(50, 900));
    expect(await helperLimits(db, { HELPER_MAX_PER_DAY: "100" })).toEqual(limits(50, 900));
    for (const [account, at] of [["one", 1000], ["one", 1010], ["two", 1000]] as const) await reserveHelperQuestion(db, account, at, limits(50, 900));
    expect(await helperUsage(db, 1020)).toEqual({ day: 3, hour: new Map([["one", 2], ["two", 1]]) });
    await resetHelperCount(db, "one");
    expect(await helperUsage(db, 1020)).toEqual({ day: 1, hour: new Map([["two", 1]]) });
    await resetHelperCount(db);
    expect((await helperUsage(db, 1020)).day).toBe(0);
  } finally { sqlite.close(); }
  // a database without migration 0004 keeps the deployment's limits
  const old = new DatabaseSync(":memory:");
  try { expect(await helperLimits(fixture(old, ["0001_accounts.sql", "0002_helper_quota.sql"]), { HELPER_MAX_PER_DAY: "100" })).toEqual(limits(30, 100)); }
  finally { old.close(); }
});
