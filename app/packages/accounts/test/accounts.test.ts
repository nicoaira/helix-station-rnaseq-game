import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { accountHandler } from "../src/accounts";
import { accountRequest, type AccountParam, type AccountStore } from "../src/core";
import { CHECKPOINTS } from "../../shared/src/checkpoints";
import { SAVE_LIMITS } from "../../shared/src/game";

const dir = mkdtempSync(join(tmpdir(), "helix-accounts-"));
const dbPath = join(dir, "test.sqlite");
const config = { TTT_GOOGLE_CLIENT_ID: "test", TTT_GOOGLE_CLIENT_SECRET: "test", TTT_ADMIN_EMAIL: "teacher@example.test", TTT_PUBLIC_URL: "http://localhost" };
const handler = accountHandler(config, dbPath);
const server = createServer((req, res) => void handler(req, res, () => res.writeHead(404).end()));
let url: string;
const hash = (s: string) => createHash("sha256").update(s).digest("base64url");
const request = (path: string, session?: string, input?: unknown, origin = config.TTT_PUBLIC_URL) => fetch(url + "/api/account/" + path, {
  redirect: "manual",
  headers: { ...(session ? { Cookie: "ttt_session=" + session } : {}), ...(input ? { Origin: origin, "Content-Type": "application/json" } : {}) },
  ...(input ? { method: "PUT", body: JSON.stringify(input) } : {}),
});

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("No test address");
  url = "http://127.0.0.1:" + addr.port;
  await request("session");
  const db = new DatabaseSync(dbPath);
  const add = db.prepare("INSERT INTO accounts (id, email) VALUES (?, ?)");
  const session = db.prepare("INSERT INTO sessions VALUES (?, ?, ?)");
  for (const id of ["teacher", "student", "other"]) {
    add.run(id, id + "@example.test");
    session.run(hash(id), id, Math.floor(Date.now() / 1000) + 120);
  }
  db.close();
});

afterAll(() => {
  server.close();
  rmSync(dir, { recursive: true, force: true });
});

function snapshot(checkpoints: string[] = []) {
  return { game: { mode: "solo", seed: 10, avatar: "custom-20000000001", humanId: "you", players: { you: { id: "you", room: "docking", choices: {}, parts: [], checkpoints } } }, terminal: { history: [] } };
}

it("requires a session and starts Google authorization with state and PKCE", async () => {
  expect((await request("session")).status).toBe(401);
  const response = await request("login");
  const location = new URL(response.headers.get("location")!);
  expect(location.origin).toBe("https://accounts.google.com");
  expect(location.searchParams.get("code_challenge_method")).toBe("S256");
  expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  const callback = await request("callback?code=mock&state=fake");
  expect(callback.headers.get("location")).toBe("/?sign-in=failed");
});

it("restricts roster and grants to the verified administrator", async () => {
  expect((await request("students", "student")).status).toBe(403);
  expect((await request("students", "student", { id: "student", maxAct: 2 })).status).toBe(403);
  const roster = await (await request("students", "teacher")).json();
  expect(roster.students.map((student: { id: string }) => student.id)).toEqual(["other", "student"]);
  expect((await request("students", "teacher", { id: "student", maxAct: 2 }, "https://example.test")).status).toBe(403);
});

it("keeps saves private, rejects stale saves and enforces the act grant", async () => {
  const newSave = snapshot();
  const later = snapshot(CHECKPOINTS.filter((c) => c.act <= 2).map((c) => c.id));
  expect((await request("save", "student", { save: later, version: null })).status).toBe(400);
  const result = await request("save", "student", { save: newSave, version: null });
  expect(result.status).toBe(200);
  const { version } = await result.json();
  expect((await (await request("session", "student")).json()).save).toEqual(newSave);
  expect((await (await request("session", "other")).json()).save).toBeNull();
  expect((await request("save", "student", { save: newSave, version: null })).status).toBe(409);
  expect((await request("students", "teacher", { id: "student", maxAct: 2 })).status).toBe(200);
  expect((await (await request("access", "student")).json()).maxAct).toBe(2);
  expect((await request("save", "student", { save: later, version })).status).toBe(200);
});

// ---- Instructor panel (ADR-0025) ----

const send = (method: string, path: string, session?: string, input: unknown = {}, origin = config.TTT_PUBLIC_URL) => fetch(url + "/api/account/" + path, {
  method,
  redirect: "manual",
  headers: { ...(session ? { Cookie: "ttt_session=" + session } : {}), Origin: origin, "Content-Type": "application/json" },
  body: JSON.stringify(input),
});

function addStudent(id: string) {
  const db = new DatabaseSync(dbPath);
  db.prepare("INSERT INTO accounts (id, email) VALUES (?, ?)").run(id, id + "@example.test");
  db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(hash(id), id, Math.floor(Date.now() / 1000) + 120);
  db.close();
}

it("shares each draft key only with its account and binds saves even at a null version", async () => {
  addStudent("draft-owner");
  addStudent("draft-peer");
  const ownerSession = await request("session", "draft-owner");
  expect(ownerSession.headers.get("Cache-Control")).toBe("no-store");
  const owner = await ownerSession.json();
  const peer = await (await request("session", "draft-peer")).json();
  expect(owner).toMatchObject({ save: null, version: null, draftKey: expect.any(String), saveScope: expect.any(String) });
  expect(owner.draftKey).not.toBe(peer.draftKey);
  expect(owner.saveScope).not.toBe(peer.saveScope);
  expect(await (await request("session", "draft-owner")).json()).toMatchObject({ draftKey: owner.draftKey });
  const access = await (await request("access", "draft-owner")).json();
  expect(access.saveScope).toBe(owner.saveScope);
  expect(access).not.toHaveProperty("draftKey");

  const body = { save: snapshot(), version: null, saveScope: owner.saveScope };
  expect((await request("save", "draft-peer", body)).status).toBe(409);
  expect((await (await request("session", "draft-peer")).json()).save).toBeNull();
  expect((await request("save", "draft-owner", body)).status).toBe(200);
});

const through = (id: string) => CHECKPOINTS.slice(0, CHECKPOINTS.findIndex((c) => c.id === id) + 1).map((c) => c.id);
const access = async (session: string) => (await request("access", session)).json() as Promise<{
  maxAct: number; rooms: string[]; jump?: { id: string; checkpoint: string; reset: boolean };
}>;

it("queues a checkpoint jump only for the selected student and grants only the rooms they need", async () => {
  addStudent("jump-target");
  addStudent("jump-peer");
  const body = { id: "jump-target", checkpoint: "qc" };
  expect((await request("jump", "jump-peer", body)).status).toBe(403);
  expect((await request("jump", "teacher", body, "https://example.test")).status).toBe(403);
  expect((await request("jump", "teacher", { ...body, checkpoint: "unknown" })).status).toBe(400);
  expect((await request("jump", "teacher", { ...body, id: "teacher" })).status).toBe(404);
  expect((await access("jump-target")).jump).toBeUndefined();
  expect((await request("jump", "teacher", body)).status).toBe(200);
  const { jump } = await access("jump-target");
  expect(jump?.checkpoint).toBe("qc");
  expect(await access("jump-target")).toMatchObject({ maxAct: 1, rooms: ["launch", "qc"] });
  expect(await access("jump-peer")).toMatchObject({ admin: false, maxAct: 1, rooms: [] });
  expect(await (await request("session", "jump-target")).json()).toMatchObject({ save: null, jump });

  // A later order replaces the pending one. Neither a stale save nor acknowledgment of the old order clears it.
  expect((await request("jump", "teacher", { ...body, checkpoint: "trim" })).status).toBe(200);
  const newer = (await access("jump-target")).jump;
  const save = snapshot(through("qc"));
  const first = await request("save", "jump-target", { save, version: null, jumpId: jump!.id });
  expect(first.status).toBe(200);
  expect((await access("jump-target")).jump).toEqual(newer);
  expect((await request("save", "jump-target", { save, version: null, jumpId: newer!.id })).status).toBe(409);
  expect((await access("jump-target")).jump).toEqual(newer);
  const { version } = await first.json();
  expect((await request("save", "jump-target", { save, version, jumpId: newer!.id })).status).toBe(200);
  expect((await access("jump-target")).jump).toBeUndefined();
  expect((await access("jump-target")).rooms).toEqual(["launch", "qc", "trim"]);
});

it("marks a jump that starts the station over, until a later plain jump replaces it or the student's save acknowledges it", async () => {
  addStudent("reset-target");
  const body = { id: "reset-target", checkpoint: "align" };
  expect((await request("jump", "teacher", { ...body, reset: "yes" })).status).toBe(400);
  expect((await access("reset-target")).jump).toBeUndefined();
  expect((await request("jump", "teacher", { ...body, reset: true })).status).toBe(200);
  const reset = (await access("reset-target")).jump;
  expect(reset).toMatchObject({ checkpoint: "align", reset: true });
  expect(reset!.id.length).toBeLessThanOrEqual(64);
  expect(await (await request("session", "reset-target")).json()).toMatchObject({ jump: reset });

  expect((await request("jump", "teacher", { ...body, reset: false })).status).toBe(200);
  expect((await access("reset-target")).jump).toMatchObject({ checkpoint: "align", reset: false });
  expect((await request("jump", "teacher", { ...body, reset: true })).status).toBe(200);
  const again = (await access("reset-target")).jump!;
  expect(again.reset).toBe(true);
  // the student's save after the reset has fewer checkpoints than before: the server accepts it and clears the order
  const save = snapshot(through("trim"));
  expect((await request("save", "reset-target", { save, version: null, jumpId: again.id })).status).toBe(200);
  expect((await access("reset-target")).jump).toBeUndefined();
});

/** Save in turn as one account, keeping the version the server returns. */
function saver(session: string) {
  let version: string | null = null;
  return async (save: unknown) => {
    const response = await request("save", session, { save, version });
    if (response.ok) version = (await response.json() as { version: string }).version;
    return response.status;
  };
}

function withExtras(checkpoints: string[], player: Record<string, unknown> = {}, terminal: Record<string, unknown> = {}) {
  const save = snapshot(checkpoints);
  Object.assign(save.game.players.you, player);
  Object.assign(save.terminal, terminal);
  return save;
}

it("keeps the new instructor routes to the signed-in administrator on the site's own origin", async () => {
  for (const [method, path, input] of [
    ["PUT", "rooms", { id: "other", room: "qc" }],
    ["PUT", "class", { maxAct: 2 }],
    ["POST", "profile", { id: "other" }],
    ["PUT", "helper", { perHour: 40, perDay: 800 }],
    ["PUT", "helper-reset", { all: true }],
  ] as const) {
    expect((await send(method, path, undefined, input)).status, path).toBe(401);
    expect((await send(method, path, "student", input)).status, path).toBe(403);
    expect((await send(method, path, "teacher", input, "https://example.test")).status, path).toBe(403);
  }
  expect((await request("students", "student")).status).toBe(403);
  expect((await request("profile", "teacher")).status).toBe(404); // the id travels in a POST body, never in the URL
  expect((await access("other")).rooms).toEqual([]);
});

it("validates room and class grants", async () => {
  const room = (input: unknown) => send("PUT", "rooms", "teacher", input).then((r) => r.status);
  expect(await room({ id: "other", room: "briefing" })).toBe(400); // Act I is always open
  expect(await room({ id: "other", room: "nowhere" })).toBe(400);
  expect(await room({ id: "other" })).toBe(400);
  expect(await room({ id: "missing", room: "qc" })).toBe(404);
  expect(await room({ id: "teacher", room: "qc" })).toBe(404);
  expect(await room({ id: "*", room: "qc" })).toBe(404);
  const cls = (input: unknown) => send("PUT", "class", "teacher", input).then((r) => r.status);
  expect(await cls({ maxAct: 5 })).toBe(400);
  expect(await cls({ maxAct: 2, room: "qc" })).toBe(400);
  expect(await cls({ room: "briefing" })).toBe(400);
  expect(await cls({})).toBe(400);
  expect((await send("PUT", "class", "teacher", "x".repeat(5000))).status).toBe(413);
});

it("a room grant lets one student save that room's checkpoints, and the earlier ones are still needed", async () => {
  const save = saver("other");
  expect(await save(snapshot(through("fastq")))).toBe(200);
  expect(await save(snapshot(through("reads")))).toBe(400);
  expect((await send("PUT", "rooms", "teacher", { id: "other", room: "qc" })).status).toBe(200);
  expect((await send("PUT", "rooms", "teacher", { id: "other", room: "qc" })).status).toBe(200); // granting twice is harmless
  expect(await access("other")).toMatchObject({ admin: false, maxAct: 1, rooms: ["qc"] });
  expect(await save(snapshot(through("qc")))).toBe(400); // "reads" (Launch Bay, Act II) is not granted
  expect((await send("PUT", "rooms", "teacher", { id: "other", room: "launch" })).status).toBe(200);
  expect((await access("other")).rooms).toEqual(["launch", "qc"]);
  expect(await save(snapshot(through("qc")))).toBe(200);
  expect(await save(snapshot(through("trim")))).toBe(400);
  expect((await access("student")).rooms).toEqual([]);
  const session = await (await request("session", "other")).json();
  expect(session).toMatchObject({ maxAct: 1, rooms: ["launch", "qc"] });
});

it("rejects saves beyond the caps on answers and the command log, and accepts saves within them", async () => {
  addStudent("caps");
  const save = saver("caps");
  const log = Array.from({ length: SAVE_LIMITS.log }, (_, i) => ({ s: "fastqc", c: "fastqc reads_" + i }));
  const answers = Object.fromEntries(Array.from({ length: SAVE_LIMITS.questions }, (_, i) => ["library_liga#" + i, [1, 0]]));
  expect(await save(withExtras([], { answers }, { log }))).toBe(200);
  const tooMany = { ...answers, "library_liga#999": [0] };
  for (const bad of [
    withExtras([], { answers: tooMany }),
    withExtras([], { answers: { "library_liga#0": Array.from({ length: SAVE_LIMITS.picks + 1 }, (_, i) => i) } }),
    withExtras([], { answers: { "library_liga#0": [SAVE_LIMITS.option + 1] } }),
    withExtras([], { answers: { "library_liga#0": [] } }),
    withExtras([], { answers: { "Library Liga": [0] } }),
    withExtras([], { answers: [] }),
    withExtras([], {}, { log: [...log, { s: "fastqc", c: "ls" }] }),
    withExtras([], {}, { log: [{ s: "fastqc", c: "x".repeat(SAVE_LIMITS.command + 1) }] }),
    withExtras([], {}, { log: [{ s: "Fast QC", c: "ls" }] }),
    withExtras([], {}, { log: [{ c: "ls" }] }),
    withExtras([], {}, { log: "ls" }),
  ]) expect(await save(bad)).toBe(400);
});

it("shows the instructor each student's progress, answers, commands and last save, without files or position", async () => {
  const before = Math.floor(Date.now() / 1000);
  const answers = { "library_liga#0": [2, 0], "pcr_polly#1": [1] };
  const log = [{ s: "launch", c: "ls -l raw_reads" }, { s: "fastqc", c: "fastqc -o qc raw_reads/*.fastq.gz" }];
  const save = withExtras(through("qc"), { room: "qc", answers, choices: { design: "full" } }, { log, history: ["ls -l raw_reads"], fs: { root: { secret: "FILE CONTENT" } } });
  const current = await (await request("session", "other")).json();
  expect((await request("save", "other", { save, version: current.version })).status).toBe(200);

  const roster = await (await request("students", "teacher")).json();
  expect(roster.access).toEqual({ maxAct: 1, rooms: [] });
  const other = roster.students.find((s: { id: string }) => s.id === "other");
  expect(other).toMatchObject({
    email: "other@example.test", maxAct: 1, rooms: ["launch", "qc"],
    progress: { room: "qc", checkpoints: through("qc"), choices: { design: "full" }, answers },
  });
  expect(other.savedAt).toBeGreaterThanOrEqual(before);
  expect(JSON.stringify(roster)).not.toContain("FILE CONTENT");
  expect(JSON.stringify(roster)).not.toContain("ls -l raw_reads");
  expect(Object.keys(roster.students.find((s: { id: string }) => s.id === "caps").progress.answers)).toHaveLength(SAVE_LIMITS.questions);
  addStudent("fresh");
  const rosterAfter = await (await request("students", "teacher")).json();
  expect(rosterAfter.students.find((s: { id: string }) => s.id === "fresh")).toMatchObject({ progress: null, savedAt: null, rooms: [] });

  const profile = await send("POST", "profile", "teacher", { id: "other" });
  expect(profile.status).toBe(200);
  const { student } = await profile.json();
  expect(student).toMatchObject({ id: "other", rooms: ["launch", "qc"], progress: { answers }, terminal: { log, history: ["ls -l raw_reads"] } });
  expect(JSON.stringify(student)).not.toContain("FILE CONTENT");
  expect((await send("POST", "profile", "teacher", { id: "missing" })).status).toBe(404);
  expect((await send("POST", "profile", "teacher", { id: "teacher" })).status).toBe(404);
  expect((await send("POST", "profile", "teacher", {})).status).toBe(400);
  const empty = await (await send("POST", "profile", "teacher", { id: "fresh" })).json();
  expect(empty.student).toMatchObject({ progress: null, savedAt: null, terminal: { log: [], history: [] } });
});

it("shows a save made under the earlier order as the game resumes it: up to the first checkpoint it lacks (ADR-0028)", async () => {
  addStudent("before-0028");
  const db = new DatabaseSync(dbPath);
  // the Sieve and the Oracle done before the launch of nf-core/rnaseq, as ADR-0019 had it
  db.prepare("UPDATE accounts SET save = ? WHERE id = ?").run(JSON.stringify(snapshot([...through("quant"), "filter", "design"])), "before-0028");
  db.close();
  const roster = await (await request("students", "teacher")).json();
  expect(roster.students.find((s: { id: string }) => s.id === "before-0028").progress.checkpoints).toEqual(through("quant"));
});

it("class grants reach every student, including later sign-ins, and are never lowered", async () => {
  const grant = await send("PUT", "class", "teacher", { maxAct: 3 });
  expect(grant.status).toBe(200);
  expect((await grant.json()).access).toEqual({ maxAct: 3, rooms: [] });
  expect((await send("PUT", "class", "teacher", { maxAct: 2 })).status).toBe(200);
  addStudent("late");
  expect(await access("late")).toMatchObject({ maxAct: 3, rooms: [] });
  expect((await access("other")).maxAct).toBe(3);
  expect((await send("PUT", "class", "teacher", { room: "sieve" })).status).toBe(200);
  expect((await access("late")).rooms).toEqual(["sieve"]);
  expect((await access("other")).rooms).toEqual(["launch", "qc", "sieve"]);
  const roster = await (await request("students", "teacher")).json();
  expect(roster.access).toEqual({ maxAct: 3, rooms: ["sieve"] });
  expect(roster.students.find((s: { id: string }) => s.id === "late")).toMatchObject({ maxAct: 1, rooms: [] }); // own grants only
  const save = saver("late");
  expect(await save(snapshot(through("quant")))).toBe(200);
  // ADR-0028: the first launch and its report come before the Sieve, so the Sieve's grant also needs their rooms
  expect(await save(snapshot(through("filter")))).toBe(400);
  for (const room of ["launch_bay", "control"]) expect((await send("PUT", "class", "teacher", { room })).status).toBe(200);
  expect(await save(snapshot(through("filter")))).toBe(200);
  expect(await save(snapshot(through("design")))).toBe(400);
});

it("the instructor sets K-mer's limits and sets a student's count, or everyone's, back to 0 (ADR-0027)", async () => {
  const now = Math.floor(Date.now() / 1000);
  const db = new DatabaseSync(dbPath);
  const ask = db.prepare("INSERT INTO helper_quota (account, asked_at) VALUES (?, ?)");
  for (const [account, ago] of [["student", 10], ["student", 20], ["other", 30], ["other", 5000]] as const) ask.run(account, now - ago);
  db.close();
  const roster = async () => (await request("students", "teacher")).json() as Promise<{ helper: unknown; students: { id: string; asked: number }[] }>;
  // other tests add students to the same database: look at these two
  const asked = async () => Object.fromEntries((await roster()).students.filter((s) => ["other", "student"].includes(s.id)).map((s) => [s.id, s.asked]));
  // the deployment's defaults until the instructor saves limits; the count is the last hour's
  expect((await roster()).helper).toEqual({ perHour: 30, perDay: 600, day: 4, max: { perHour: 500, perDay: 10_000 } });
  expect(await asked()).toEqual({ other: 1, student: 2 });
  const helper = (input: unknown) => send("PUT", "helper", "teacher", input).then((r) => r.status);
  for (const bad of [{ perHour: 0, perDay: 600 }, { perHour: 501, perDay: 600 }, { perHour: 30, perDay: 10_001 }, { perHour: 2.5, perDay: 600 }, { perHour: 30 }, {}]) {
    expect(await helper(bad), JSON.stringify(bad)).toBe(400);
  }
  expect(await helper({ perHour: 60, perDay: 1200 })).toBe(200);
  expect((await roster()).helper).toMatchObject({ perHour: 60, perDay: 1200 });
  expect(await helper({ perHour: 10, perDay: 200 })).toBe(200); // lowering is allowed too
  expect((await roster()).helper).toMatchObject({ perHour: 10, perDay: 200 });
  expect((await (await send("POST", "profile", "teacher", { id: "student" })).json()).student.asked).toBe(2);
  // reset one student, then everyone; only students can be named
  const reset = (input: unknown) => send("PUT", "helper-reset", "teacher", input).then((r) => r.status);
  for (const bad of [{ id: "teacher" }, { id: "missing" }, { id: "student", all: true }, { all: false }, {}]) expect(await reset(bad), JSON.stringify(bad)).toBe(400);
  expect(await reset({ id: "student" })).toBe(200);
  expect(await asked()).toEqual({ other: 1, student: 0 });
  expect(await reset({ all: true })).toBe(200);
  expect(await asked()).toEqual({ other: 0, student: 0 });
  expect((await roster()).helper).toMatchObject({ day: 0 });
});

it("students keep their act grant and can save, and the roster still grants acts, on a database without the instructor-panel tables", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0001_accounts.sql", import.meta.url), "utf8"));
  db.prepare("INSERT INTO accounts (id, email, maxAct) VALUES ('old', 'old@example.test', 2)").run();
  db.prepare("INSERT INTO accounts (id, email) VALUES ('teacher', 'teacher@example.test')").run();
  for (const id of ["old", "teacher"]) db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(hash(id), id, Math.floor(Date.now() / 1000) + 120);
  const store: AccountStore = {
    async first<T>(sql: string, ...params: AccountParam[]) { return db.prepare(sql).get(...params) as T | undefined; },
    async all<T>(sql: string, ...params: AccountParam[]) { return db.prepare(sql).all(...params) as T[]; },
    async run(sql, ...params) { return Number(db.prepare(sql).run(...params).changes); },
  };
  const call = (path: string, input?: unknown, session = "old") => accountRequest(new Request("http://localhost/api/account/" + path, {
    method: input ? "PUT" : "GET",
    headers: { Cookie: "ttt_session=" + session, Origin: config.TTT_PUBLIC_URL, "Content-Type": "application/json" },
    ...(input ? { body: JSON.stringify(input) } : {}),
  }), config, () => store);
  expect(await (await call("access")).json()).toMatchObject({ admin: false, maxAct: 2, rooms: [] });
  expect((await call("save", { save: snapshot(through("trim")), version: null })).status).toBe(200);
  const roster = await call("students", undefined, "teacher");
  expect(roster.status).toBe(200);
  expect(await roster.json()).toMatchObject({
    access: { maxAct: 1, rooms: [] },
    students: [{ id: "old", maxAct: 2, rooms: [], savedAt: null, progress: { room: "docking", checkpoints: through("trim") }, asked: 0 }],
    helper: null, // no K-mer tables either: the panel says the counts are not available
  });
  expect((await call("students", { id: "old", maxAct: 3 }, "teacher")).status).toBe(200);
  expect(await (await call("access")).json()).toMatchObject({ admin: false, maxAct: 3, rooms: [] });
  db.close();
});

it("a jump fails before granting anything on a database without migration 0005, and saves still work", async () => {
  const db = new DatabaseSync(":memory:");
  for (const file of ["0001_accounts.sql", "0002_helper_quota.sql", "0003_instructor_panel.sql", "0004_helper_limits.sql"]) {
    db.exec(readFileSync(new URL("../migrations/" + file, import.meta.url), "utf8"));
  }
  db.prepare("INSERT INTO accounts (id, email) VALUES ('old', 'old@example.test')").run();
  db.prepare("INSERT INTO accounts (id, email) VALUES ('teacher', 'teacher@example.test')").run();
  for (const id of ["old", "teacher"]) db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(hash(id), id, Math.floor(Date.now() / 1000) + 120);
  const store: AccountStore = {
    async first<T>(sql: string, ...params: AccountParam[]) { return db.prepare(sql).get(...params) as T | undefined; },
    async all<T>(sql: string, ...params: AccountParam[]) { return db.prepare(sql).all(...params) as T[]; },
    async run(sql, ...params) { return Number(db.prepare(sql).run(...params).changes); },
  };
  const call = (path: string, input?: unknown, session = "old") => accountRequest(new Request("http://localhost/api/account/" + path, {
    method: input ? "PUT" : "GET",
    headers: { Cookie: "ttt_session=" + session, Origin: config.TTT_PUBLIC_URL, "Content-Type": "application/json" },
    ...(input ? { body: JSON.stringify(input) } : {}),
  }), config, () => store);
  expect((await call("jump", { id: "old", checkpoint: "qc" }, "teacher")).status).toBe(500);
  expect(db.prepare("SELECT count(*) AS n FROM room_grants").get()).toEqual({ n: 0 });
  expect(await (await call("access")).json()).toMatchObject({ admin: false, maxAct: 1, rooms: [] });
  expect((await call("save", { save: snapshot(), version: null, jumpId: "stale" })).status).toBe(200);
  db.close();
});
