import type { AccountStore } from "./core.ts";

const hour = 3600;
const day = 24 * hour;
/** Seconds between two questions of one student: a double click does not cost two questions. */
const spacing = 3;

/** The deployment's defaults; the instructor panel can change them (ADR-0027). */
export interface HelperLimitEnv {
  HELPER_MAX_PER_STUDENT_PER_HOUR?: string;
  HELPER_MAX_PER_DAY?: string;
}

export interface HelperLimits {
  /** Questions per student in any hour. */
  perHour: number;
  /** Questions of the whole class in any 24 hours. */
  perDay: number;
}

/** The highest values the panel accepts: a typo cannot open the API key to unlimited use. */
export const HELPER_LIMIT_MAX: HelperLimits = { perHour: 500, perDay: 10_000 };
/** The same defaults as the local helper (app/.env.example, ADR-0008). */
const DEFAULTS: HelperLimits = { perHour: 30, perDay: 600 };

/** Checks one limit from the panel or the environment: a whole number from 1 to its maximum. */
export function validLimit(key: keyof HelperLimits, value: unknown): number | undefined {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= HELPER_LIMIT_MAX[key] ? n : undefined;
}

export function defaultLimits(env: HelperLimitEnv): HelperLimits {
  return {
    perHour: validLimit("perHour", env.HELPER_MAX_PER_STUDENT_PER_HOUR) ?? DEFAULTS.perHour,
    perDay: validLimit("perDay", env.HELPER_MAX_PER_DAY) ?? DEFAULTS.perDay,
  };
}

/** The limits in force: the instructor's, else the deployment's (also while migration 0004 is not applied). */
export async function helperLimits(db: AccountStore, env: HelperLimitEnv): Promise<HelperLimits> {
  try {
    const row = await db.first<HelperLimits>("SELECT per_hour AS perHour, per_day AS perDay FROM helper_limits WHERE id = 1");
    if (row) return { perHour: row.perHour, perDay: row.perDay };
  } catch { /* table not created yet */ }
  return defaultLimits(env);
}

export async function setHelperLimits(db: AccountStore, limits: HelperLimits): Promise<void> {
  await db.run(`INSERT INTO helper_limits (id, per_hour, per_day) VALUES (1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET per_hour = excluded.per_hour, per_day = excluded.per_day`, limits.perHour, limits.perDay);
}

/** Back to 0 questions for one student, or for everyone (account undefined). The questions themselves are never stored. */
export async function resetHelperCount(db: AccountStore, account?: string): Promise<void> {
  if (account === undefined) await db.run("DELETE FROM helper_quota");
  else await db.run("DELETE FROM helper_quota WHERE account = ?", account);
}

/** Questions asked: by each account in the last hour, and by the class in the last 24 hours. */
export async function helperUsage(db: AccountStore, now: number): Promise<{ day: number; hour: Map<string, number> }> {
  const total = await db.first<{ n: number }>("SELECT count(*) AS n FROM helper_quota WHERE asked_at > ?", now - day);
  const rows = await db.all<{ account: string; n: number }>(
    "SELECT account, count(*) AS n FROM helper_quota WHERE asked_at > ? GROUP BY account", now - hour,
  );
  return { day: total?.n ?? 0, hour: new Map(rows.map((r) => [r.account, r.n])) };
}

/** Which limit refused a question: the class's day, the student's hour, or the few seconds between two questions. */
export type QuotaRefusal = "class" | "student" | "wait";

/** Counts one question, or says which limit refuses it. */
export async function reserveHelperQuestion(db: AccountStore, account: string, now: number, limits: HelperLimits): Promise<QuotaRefusal | null> {
  await db.run("DELETE FROM helper_quota WHERE asked_at <= ?", now - day);
  // The checks and insert are one write, so simultaneous Worker requests share the same quota.
  const changes = await db.run(`
    INSERT INTO helper_quota (account, asked_at)
    SELECT ?1, ?2
    WHERE (SELECT count(*) FROM helper_quota WHERE asked_at > ?3) < ?4
      AND (SELECT count(*) FROM helper_quota WHERE account = ?1 AND asked_at > ?5) < ?6
      AND NOT EXISTS (SELECT 1 FROM helper_quota WHERE account = ?1 AND asked_at > ?7)
  `, account, now, now - day, limits.perDay, now - hour, limits.perHour, now - spacing);
  if (changes === 1) return null;
  const usage = await helperUsage(db, now);
  if (usage.day >= limits.perDay) return "class";
  if ((usage.hour.get(account) ?? 0) >= limits.perHour) return "student";
  return "wait";
}
