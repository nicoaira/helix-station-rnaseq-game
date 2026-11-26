import type { AccountStore } from "./core.ts";

const hour = 3600;
const day = 24 * hour;

export async function reserveHelperQuestion(db: AccountStore, account: string, now: number, dailyLimit: number): Promise<boolean> {
  await db.run("DELETE FROM helper_quota WHERE asked_at <= ?", now - day);
  // The checks and insert are one write, so simultaneous Worker requests share the same quota.
  const changes = await db.run(`
    INSERT INTO helper_quota (account, asked_at)
    SELECT ?1, ?2
    WHERE (SELECT count(*) FROM helper_quota WHERE asked_at > ?3) < ?4
      AND (SELECT count(*) FROM helper_quota WHERE account = ?1 AND asked_at > ?5) < 5
      AND NOT EXISTS (SELECT 1 FROM helper_quota WHERE account = ?1 AND asked_at > ?6)
  `, account, now, now - day, dailyLimit, now - hour, now - 3);
  return changes === 1;
}
