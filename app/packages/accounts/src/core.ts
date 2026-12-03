import { base64url, createRemoteJWKSet, jwtVerify } from "jose";
import { CHECKPOINTS, GRANTABLE_ROOMS, checkpointAllowed, routePrefix, type Access } from "../../shared/src/checkpoints.ts";
import { isCustomAvatar } from "../../shared/src/avatar.ts";
import { SAVE_LIMITS } from "../../shared/src/game.ts";
import {
  HELPER_LIMIT_MAX, helperLimits, helperUsage, resetHelperCount, setHelperLimits, validLimit, type HelperLimitEnv,
} from "./helper-quota.ts";

export interface AccountEnv extends HelperLimitEnv {
  TTT_GOOGLE_CLIENT_ID?: string;
  TTT_GOOGLE_CLIENT_SECRET?: string;
  TTT_ADMIN_EMAIL?: string;
  TTT_PUBLIC_URL?: string;
}

export type AccountParam = string | number | null;
export interface AccountStore {
  first<T>(sql: string, ...params: AccountParam[]): Promise<T | undefined>;
  all<T>(sql: string, ...params: AccountParam[]): Promise<T[]>;
  run(sql: string, ...params: AccountParam[]): Promise<number>;
}

type Account = { id: string; email: string; maxAct: number; save: string | null };

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const random = () => base64url.encode(crypto.getRandomValues(new Uint8Array(32)));
/** Marks an instructor's station jump that starts the station over (ADR-0029); the id stays within the 64 characters a save may acknowledge. */
const RESET_PREFIX = "reset-";
const utf8 = new TextEncoder();
const hash = async (value: string) => base64url.encode(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8.encode(value))));
/** A browser draft is encrypted with a per-account key that the server only returns after authentication. */
async function saveDraftKey(secret: string, accountId: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", utf8.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const raw = await crypto.subtle.sign("HMAC", key, utf8.encode(`ttt-tab-draft-v1:${accountId}`));
  return base64url.encode(new Uint8Array(raw));
}
const sessionAge = 60 * 60 * 24 * 7;
const oauthAge = 600;
// Leave room for the other columns in D1's 2 MB row limit.
const maxBody = 1_900_000;

function cookie(req: Request, name: string) {
  return req.headers.get("cookie")?.split(/;\s*/).find((v) => v.startsWith(name + "="))?.slice(name.length + 1) ?? "";
}

function headers() {
  return new Headers({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
}

export function json(status: number, data: unknown, cookies: string[] = []) {
  const result = headers();
  for (const cookie of cookies) result.append("Set-Cookie", cookie);
  return Response.json(data, { status, headers: result });
}

function redirect(location: string, ...cookies: string[]) {
  const result = headers();
  result.set("Location", location);
  for (const cookie of cookies) result.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers: result });
}

export class RequestError extends Error {
  readonly status: number;
  constructor(status: number) {
    super();
    this.status = status;
  }
}

export async function readJson(req: Request, limit = maxBody): Promise<unknown> {
  if (!req.headers.get("content-type")?.startsWith("application/json")) throw new RequestError(415);
  if (Number(req.headers.get("content-length")) > limit) throw new RequestError(413);
  if (!req.body) throw new RequestError(400);
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let value = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        throw new RequestError(413);
      }
      value += decoder.decode(chunk.value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  try { return JSON.parse(value + decoder.decode()); }
  catch { throw new RequestError(400); }
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

const answerKey = /^[a-z0-9_]{1,60}#\d{1,3}$/;
const consoleId = /^[a-z]{1,16}$/;

/** Multiple-choice answers (ADR-0025): options picked in order, per question. */
export function validAnswers(value: unknown): boolean {
  if (!record(value)) return false;
  const entries = Object.entries(value);
  return entries.length <= SAVE_LIMITS.questions && entries.every(([key, picks]) => answerKey.test(key)
    && Array.isArray(picks) && picks.length >= 1 && picks.length <= SAVE_LIMITS.picks
    && picks.every((n) => Number.isInteger(n) && n >= 0 && n <= SAVE_LIMITS.option));
}

/** The terminal commands with the console each was typed in (ADR-0025). */
export function validLog(value: unknown): boolean {
  return Array.isArray(value) && value.length <= SAVE_LIMITS.log && value.every((entry) => record(entry)
    && typeof entry.s === "string" && consoleId.test(entry.s)
    && typeof entry.c === "string" && entry.c.length <= SAVE_LIMITS.command);
}

export function validSave(value: unknown, maxAct: number, rooms: readonly string[] = []): boolean {
  if (!record(value) || !record(value.game) || !record(value.terminal)) return false;
  const game = value.game;
  if (game.mode !== "solo" || game.humanId !== "you" || !Number.isSafeInteger(game.seed)
    || !isCustomAvatar(game.avatar) || !record(game.players)) return false;
  const p = game.players.you;
  if (Object.keys(game.players).length !== 1 || !record(p) || p.id !== "you" || typeof p.room !== "string"
    || !record(p.choices) || !Array.isArray(p.parts) || !p.parts.every((part) => typeof part === "string")
    || !Array.isArray(p.checkpoints)) return false;
  if (p.answers !== undefined && !validAnswers(p.answers)) return false;
  if (value.terminal.log !== undefined && !validLog(value.terminal.log)) return false;
  const access: Access = { maxAct, rooms };
  return p.checkpoints.every((id, i) => id === CHECKPOINTS[i]?.id && checkpointAllowed(CHECKPOINTS[i]!, access));
}

/**
 * Students keep playing with their act grant if migration 0003 is not applied
 * yet on a database (ADR-0025): the reads and writes it adds fall back.
 */
async function optional<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try { return await read(); }
  catch { return fallback; }
}

const inRouteOrder = (rooms: Iterable<string>) => {
  const set = new Set(rooms);
  return GRANTABLE_ROOMS.filter((room) => set.has(room));
};

async function classAccess(db: AccountStore): Promise<Access> {
  const row = await db.first<{ maxAct: number }>("SELECT maxAct FROM class_access WHERE id = 1");
  const rooms = await db.all<{ room: string }>("SELECT room FROM room_grants WHERE account = '*'");
  return { maxAct: row?.maxAct ?? 1, rooms: inRouteOrder(rooms.map((r) => r.room)) };
}

/** A student's own grants plus the class's (ADR-0025). */
async function studentAccess(db: AccountStore, account: Account): Promise<Access> {
  const row = await optional(() => db.first<{ maxAct: number }>("SELECT maxAct FROM class_access WHERE id = 1"), undefined);
  const rooms = await optional(() => db.all<{ room: string }>("SELECT room FROM room_grants WHERE account IN (?, '*')", account.id), []);
  return { maxAct: Math.max(account.maxAct, row?.maxAct ?? 1), rooms: inRouteOrder(rooms.map((r) => r.room)) };
}

const parse = (text: unknown): unknown => {
  if (typeof text !== "string") return undefined;
  try { return JSON.parse(text); }
  catch { return undefined; }
};

/** The parts of a saved player the instructor's panel shows: never the position, files or avatar. */
function progressOf(text: unknown) {
  const p = parse(text);
  if (!record(p)) return null;
  return {
    room: typeof p.room === "string" ? p.room : null,
    // on today's route, as the game reads the save when it loads it (ADR-0028)
    checkpoints: Array.isArray(p.checkpoints) ? routePrefix(p.checkpoints.filter((id): id is string => typeof id === "string")) : [],
    choices: record(p.choices) ? p.choices : {},
    answers: validAnswers(p.answers) ? p.answers : {},
  };
}

function terminalOf(logText: unknown, historyText: unknown) {
  const log = parse(logText);
  const history = parse(historyText);
  return {
    log: validLog(log) ? log as unknown[] : [],
    history: Array.isArray(history)
      ? history.filter((c): c is string => typeof c === "string").slice(-100).map((c) => c.slice(0, SAVE_LIMITS.command))
      : [],
  };
}

const studentColumns = `accounts.id, accounts.email, accounts.maxAct, save_times.saved AS savedAt,
  json_extract(accounts.save, '$.game.players.you') AS player`;
type StudentRow = { id: string; email: string; maxAct: number; savedAt: number | null; player: string | null };

/** Return the account for an unexpired session, without reading its saved game. */
export async function sessionAccountId(req: Request, db: AccountStore, now: number): Promise<string | undefined> {
  const token = cookie(req, "ttt_session");
  if (!token) return undefined;
  const row = await db.first<{ account: string }>(
    "SELECT account FROM sessions WHERE token = ? AND expires > ?", await hash(token), now,
  );
  return row?.account;
}

export async function accountRequest(req: Request, env: AccountEnv, store: () => AccountStore): Promise<Response> {
  const url = new URL(req.url);
  const route = url.pathname.slice("/api/account/".length);
  const clientId = env.TTT_GOOGLE_CLIENT_ID;
  const secret = env.TTT_GOOGLE_CLIENT_SECRET;
  const adminEmail = env.TTT_ADMIN_EMAIL?.trim().toLowerCase();
  if (!clientId || !secret || !adminEmail || !env.TTT_PUBLIC_URL) return json(503, { error: "Sign-in is not configured." });
  const origin = new URL(env.TTT_PUBLIC_URL).origin;
  const https = origin.startsWith("https:");
  if (!https && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return json(503, { error: "Sign-in is not configured." });
  const makeCookie = (name: string, value: string, age: number) =>
    `${name}=${value}; Max-Age=${age}; Path=/; HttpOnly; SameSite=Lax${https ? "; Secure" : ""}`;
  const callback = origin + "/api/account/callback";
  const asAdmin = (account: Account) => account.email.toLowerCase() === adminEmail;
  const now = Math.floor(Date.now() / 1000);

  try {
    const db = store();
    if (route === "login" && req.method === "GET") {
      const state = random();
      const verifier = random();
      await db.run("DELETE FROM oauth WHERE expires <= ?", now);
      await db.run("INSERT INTO oauth VALUES (?, ?, ?)", await hash(state), verifier, now + oauthAge);
      const params = new URLSearchParams({
        client_id: clientId, redirect_uri: callback, response_type: "code", scope: "openid email",
        state, nonce: state, code_challenge: await hash(verifier), code_challenge_method: "S256", prompt: "select_account",
      });
      return redirect("https://accounts.google.com/o/oauth2/v2/auth?" + params, makeCookie("ttt_oauth", state, oauthAge));
    }
    if (route === "callback" && req.method === "GET") {
      const expired = makeCookie("ttt_oauth", "", 0);
      const state = url.searchParams.get("state");
      const code = url.searchParams.get("code");
      if (!state || !code || state !== cookie(req, "ttt_oauth")) return redirect("/?sign-in=failed", expired);
      const exchange = await db.first<{ verifier: string }>("DELETE FROM oauth WHERE state = ? AND expires > ? RETURNING verifier", await hash(state), now);
      if (!exchange) return redirect("/?sign-in=failed", expired);
      const token = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        body: new URLSearchParams({ client_id: clientId, client_secret: secret, redirect_uri: callback, grant_type: "authorization_code", code, code_verifier: exchange.verifier }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!token.ok) return redirect("/?sign-in=failed", expired);
      const tokens: unknown = await token.json();
      if (!record(tokens) || typeof tokens.id_token !== "string") return redirect("/?sign-in=failed", expired);
      const { payload } = await jwtVerify(tokens.id_token, googleKeys, {
        issuer: ["https://accounts.google.com", "accounts.google.com"],
        audience: clientId, algorithms: ["RS256"], requiredClaims: ["exp", "sub", "nonce"],
      });
      const { sub, email, email_verified, nonce } = payload;
      if (!sub || typeof email !== "string" || !email || email_verified !== true || nonce !== state) return redirect("/?sign-in=failed", expired);
      await db.run("INSERT INTO accounts (id, email) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET email=excluded.email", sub, email);
      await db.run("DELETE FROM sessions WHERE expires <= ? OR token = ?", now, await hash(cookie(req, "ttt_session")));
      const session = random();
      await db.run("INSERT INTO sessions VALUES (?, ?, ?)", await hash(session), sub, now + sessionAge);
      return redirect("/", expired, makeCookie("ttt_session", session, sessionAge));
    }

    const sessionCookie = cookie(req, "ttt_session");
    if (!sessionCookie) return json(401, { error: "Sign in to continue." });
    const session = await hash(sessionCookie);
    const account = await db.first<Account>("SELECT accounts.* FROM accounts JOIN sessions ON sessions.account = accounts.id WHERE token = ? AND expires > ?", session, now);
    if (!account) return json(401, { error: "Sign in to continue." });
    const admin = asAdmin(account);
    if (req.method !== "GET" && req.headers.get("origin") !== origin) return json(403, { error: "Request rejected." });
    const { maxAct, rooms } = admin ? { maxAct: 4, rooms: [] } : await studentAccess(db, account);
    if ((route === "session" || route === "access") && req.method === "GET") {
      // Read the command before reporting it, but only after its room grants are visible.
      const jump = admin ? undefined : await optional(() => db.first<{ id: string; checkpoint: string }>(
        "SELECT id, checkpoint FROM checkpoint_jumps WHERE account = ?", account.id,
      ), undefined);
      const target = jump && CHECKPOINTS.find((c) => c.id === jump.checkpoint);
      const ready = target && CHECKPOINTS.slice(0, CHECKPOINTS.indexOf(target) + 1).every((c) => checkpointAllowed(c, { maxAct, rooms }));
      // "Start this station over" travels in the instruction's id, so migration 0005 needs no new column.
      const access = { admin, maxAct, rooms, ...(ready ? { jump: { ...jump, reset: jump.id.startsWith(RESET_PREFIX) } } : {}) };
      const draftKey = await saveDraftKey(secret, account.id);
      const saveScope = await hash(draftKey);
      if (route === "access") return json(200, { ...access, saveScope });
      return json(200, { ...access, draftKey, saveScope, save: account.save ? JSON.parse(account.save) : null, version: account.save ? await hash(account.save) : null });
    }
    if (route === "logout" && req.method === "POST") {
      await db.run("DELETE FROM sessions WHERE token = ?", session);
      return json(200, {}, [makeCookie("ttt_session", "", 0)]);
    }
    if (route === "save" && req.method === "PUT") {
      const input = await readJson(req);
      if (!record(input) || !validSave(input.save, maxAct, rooms)) return json(400, { error: "Invalid save or stage is locked." });
      // Older open clients omit saveScope. Current clients cannot write across an account switch, even for an empty save.
      if (input.saveScope !== undefined && input.saveScope !== await hash(await saveDraftKey(secret, account.id))) {
        return json(409, { error: "The signed-in account changed. Reload before continuing." });
      }
      const version = account.save ? await hash(account.save) : null;
      if (input.version !== version) return json(409, { error: "The save changed in another tab or device." });
      const serialized = JSON.stringify(input.save);
      // Match the previous snapshot and the still-active session in the same update.
      const changed = await db.run(`
        UPDATE accounts SET save = ? WHERE id = ? AND save IS ?
        AND EXISTS (SELECT 1 FROM sessions WHERE token = ? AND account = accounts.id AND expires > ?)
      `, serialized, account.id, account.save, session, now);
      if (!changed) return json(409, { error: "The save changed in another tab or device." });
      // Acknowledge only this student's exact instruction, and only after their save succeeds.
      if (!admin && typeof input.jumpId === "string" && input.jumpId.length <= 64) {
        await optional(() => db.run("DELETE FROM checkpoint_jumps WHERE account = ? AND id = ?", account.id, input.jumpId as string), 0);
      }
      await optional(() => db.run(
        "INSERT INTO save_times (account, saved) VALUES (?, ?) ON CONFLICT(account) DO UPDATE SET saved = excluded.saved", account.id, now,
      ), 0);
      return json(200, { version: await hash(serialized) });
    }
    // Instructor routes (ADR-0023, ADR-0025, ADR-0027). Account ids travel in request bodies, never in URLs.
    if (route === "students" || route === "rooms" || route === "class" || route === "profile" || route === "helper" || route === "helper-reset" || route === "jump") {
      if (!admin) return json(403, { error: "Admin access required." });
      const isStudent = async (id: unknown) => typeof id === "string"
        && !!await db.first("SELECT 1 FROM accounts WHERE id = ? AND lower(email) != ?", id, adminEmail);
      if (route === "students" && req.method === "GET") {
        // Without migration 0003 (a D1 database not migrated yet) the roster and act grants still work.
        const rows = await optional(() => db.all<StudentRow>(`SELECT ${studentColumns} FROM accounts
          LEFT JOIN save_times ON save_times.account = accounts.id WHERE lower(accounts.email) != ? ORDER BY accounts.email`, adminEmail), null)
          ?? await db.all<StudentRow>(`SELECT ${studentColumns.replace("save_times.saved", "NULL")} FROM accounts
            WHERE lower(accounts.email) != ? ORDER BY accounts.email`, adminEmail);
        const grants = await optional(() => db.all<{ account: string; room: string }>("SELECT account, room FROM room_grants WHERE account != '*'"), []);
        const usage = await optional(() => helperUsage(db, now), null);
        const students = rows.map((row) => ({
          id: row.id, email: row.email, maxAct: row.maxAct, savedAt: row.savedAt ?? null,
          rooms: inRouteOrder(grants.filter((g) => g.account === row.id).map((g) => g.room)),
          progress: progressOf(row.player), asked: usage?.hour.get(row.id) ?? 0,
        }));
        const helper = usage && { ...await helperLimits(db, env), day: usage.day, max: HELPER_LIMIT_MAX };
        return json(200, { access: await optional(() => classAccess(db), { maxAct: 1, rooms: [] }), students, helper });
      }
      // K-mer's limits (ADR-0027): the instructor may raise or lower them, within HELPER_LIMIT_MAX.
      if (route === "helper" && req.method === "PUT") {
        const input = await readJson(req, 4096);
        const perHour = record(input) ? validLimit("perHour", input.perHour) : undefined;
        const perDay = record(input) ? validLimit("perDay", input.perDay) : undefined;
        if (perHour === undefined || perDay === undefined) return json(400, { error: "Invalid limit." });
        await setHelperLimits(db, { perHour, perDay });
        return json(200, {});
      }
      // Back to 0 questions, for one student or for the whole class. Only K-mer's count goes: no save, grant or answer.
      if (route === "helper-reset" && req.method === "PUT") {
        const input = await readJson(req, 4096);
        if (record(input) && input.all === true && input.id === undefined) await resetHelperCount(db);
        else if (record(input) && input.all === undefined && await isStudent(input.id)) await resetHelperCount(db, input.id as string);
        else return json(400, { error: "Invalid student." });
        return json(200, {});
      }
      if (route === "students" && req.method === "PUT") {
        const input = await readJson(req, 4096);
        if (!record(input) || typeof input.id !== "string" || typeof input.maxAct !== "number" || ![1, 2, 3, 4].includes(input.maxAct)) {
          return json(400, { error: "Invalid student or act." });
        }
        const changed = await db.run("UPDATE accounts SET maxAct = max(maxAct, ?) WHERE id = ? AND lower(email) != ?", input.maxAct, input.id, adminEmail);
        return changed ? json(200, {}) : json(404, { error: "Student not found." });
      }
      if (route === "jump" && req.method === "PUT") {
        const input = await readJson(req, 4096);
        if (!record(input) || typeof input.id !== "string") return json(400, { error: "Invalid student." });
        const index = CHECKPOINTS.findIndex((c) => c.id === input.checkpoint);
        if (index < 0) return json(400, { error: "Invalid checkpoint." });
        if (input.reset !== undefined && typeof input.reset !== "boolean") return json(400, { error: "Invalid reset." });
        if (!await isStudent(input.id)) return json(404, { error: "Student not found." });
        // Check the migration before granting anything. Open only rooms on the route through the destination.
        await db.first("SELECT 1 FROM checkpoint_jumps LIMIT 1");
        const path = inRouteOrder(CHECKPOINTS.slice(0, index + 1).map((c) => c.room));
        if (path.length) await db.run(
          "INSERT INTO room_grants (account, room) SELECT ?, value FROM json_each(?) WHERE true ON CONFLICT DO NOTHING",
          input.id, JSON.stringify(path),
        );
        await db.run(`INSERT INTO checkpoint_jumps (account, id, checkpoint) VALUES (?, ?, ?)
          ON CONFLICT(account) DO UPDATE SET id = excluded.id, checkpoint = excluded.checkpoint`,
          input.id, (input.reset ? RESET_PREFIX : "") + random(), CHECKPOINTS[index]!.id);
        return json(200, {});
      }
      if (route === "rooms" && req.method === "PUT") {
        const input = await readJson(req, 4096);
        if (!record(input) || typeof input.id !== "string" || typeof input.room !== "string" || !GRANTABLE_ROOMS.includes(input.room)) {
          return json(400, { error: "Invalid student or room." });
        }
        if (!await isStudent(input.id)) return json(404, { error: "Student not found." });
        await db.run("INSERT INTO room_grants (account, room) VALUES (?, ?) ON CONFLICT DO NOTHING", input.id, input.room);
        return json(200, {});
      }
      if (route === "class" && req.method === "PUT") {
        const input = await readJson(req, 4096);
        if (record(input) && typeof input.maxAct === "number" && [1, 2, 3, 4].includes(input.maxAct) && input.room === undefined) {
          await db.run(`INSERT INTO class_access (id, maxAct) VALUES (1, ?)
            ON CONFLICT(id) DO UPDATE SET maxAct = max(maxAct, excluded.maxAct)`, input.maxAct);
        } else if (record(input) && typeof input.room === "string" && GRANTABLE_ROOMS.includes(input.room) && input.maxAct === undefined) {
          await db.run("INSERT INTO room_grants (account, room) VALUES ('*', ?) ON CONFLICT DO NOTHING", input.room);
        } else return json(400, { error: "Invalid act or room." });
        return json(200, { access: await classAccess(db) });
      }
      if (route === "profile" && req.method === "POST") {
        const input = await readJson(req, 4096);
        if (!record(input) || typeof input.id !== "string") return json(400, { error: "Invalid student." });
        const row = await db.first<StudentRow & { log: string | null; history: string | null }>(`SELECT ${studentColumns},
          json_extract(accounts.save, '$.terminal.log') AS log, json_extract(accounts.save, '$.terminal.history') AS history
          FROM accounts LEFT JOIN save_times ON save_times.account = accounts.id WHERE accounts.id = ? AND lower(accounts.email) != ?`,
        input.id, adminEmail);
        if (!row) return json(404, { error: "Student not found." });
        const grants = await db.all<{ room: string }>("SELECT room FROM room_grants WHERE account = ?", row.id);
        const usage = await optional(() => helperUsage(db, now), null);
        return json(200, {
          access: await classAccess(db),
          student: {
            id: row.id, email: row.email, maxAct: row.maxAct, savedAt: row.savedAt ?? null,
            rooms: inRouteOrder(grants.map((g) => g.room)), progress: progressOf(row.player), terminal: terminalOf(row.log, row.history),
            asked: usage?.hour.get(row.id) ?? 0,
          },
        });
      }
    }
    return json(404, { error: "Not found" });
  } catch (error) {
    if (route === "callback") return redirect("/?sign-in=failed", makeCookie("ttt_oauth", "", 0));
    return json(error instanceof RequestError ? error.status : 500, { error: "Account request failed." });
  }
}
