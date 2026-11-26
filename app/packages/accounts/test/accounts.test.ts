import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { accountHandler } from "../src/accounts";
import { CHECKPOINTS } from "../../shared/src/checkpoints";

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
