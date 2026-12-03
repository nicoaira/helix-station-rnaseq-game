import { spawnSync } from "node:child_process";

// ACCOUNTS binding: Worker queries and migrations in packages/accounts. Keep
// this list current when a feature adds a required table or column.
const required = {
  accounts: ["id", "email", "maxAct", "save"],
  sessions: ["token", "account", "expires"],
  oauth: ["state", "verifier", "expires"],
  helper_quota: ["account", "asked_at"],
  room_grants: ["account", "room"],
  class_access: ["id", "maxAct"],
  save_times: ["account", "saved"],
  helper_limits: ["id", "per_hour", "per_day"],
  checkpoint_jumps: ["account", "id", "checkpoint"],
};
const tables = Object.keys(required);
const batch = [
  // table_info also returns columns for a view; require real tables separately.
  { sql: `SELECT name FROM main.sqlite_schema WHERE type = 'table' AND name IN (${tables.map((table) => `'${table}'`).join(", ")})` },
  ...tables.map((table) => ({ sql: `PRAGMA main.table_info('${table}')` })),
];

export function preflightD1(env, run = spawnSync, output = console) {
  const fail = (message) => {
    output.error(`D1 schema preflight failed: ${message}`);
    return 1;
  };
  const dbId = env.HELIX_D1_ID ?? "";
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(dbId)) {
    return fail("Set HELIX_D1_ID to the D1 database UUID for the selected deployment environment.");
  }
  if (!env.CLOUDFLARE_ACCOUNT_ID?.trim() || !env.CLOUDFLARE_API_TOKEN?.trim()) {
    return fail("Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN for the selected environment; the CI token needs D1 Read access.");
  }

  const query = run("pnpm", ["exec", "cf", "d1", "query", dbId, "--quiet", "--batch", JSON.stringify(batch)], {
    cwd: new URL("../", import.meta.url),
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
  });
  // Never print the CLI's raw stdout, stderr or error; they can contain IDs.
  if (query.error || query.status !== 0) {
    return fail("cf could not query schema metadata. Check that the pinned CLI is installed, the selected account and database are correct, and the CI token has D1 Read access.");
  }

  // cf 1.0.0-rc.6 prints the unwrapped result array. A failed statement can
  // appear in that array even when the process exits successfully.
  let results;
  try { results = JSON.parse(query.stdout); } catch { /* rejected below */ }
  if (!Array.isArray(results) || results.length !== batch.length || results.some((result) =>
    result?.success !== true || !Array.isArray(result.results) || result.results.some((row) => typeof row?.name !== "string")
  )) {
    return fail("cf returned incomplete, malformed or failed schema results. Verify the pinned CLI and D1 Read access, then rerun the workflow.");
  }

  const existing = new Set(results[0].results.map((row) => row.name));
  const missing = tables.flatMap((table, i) => {
    if (!existing.has(table)) return [`table ${table}`];
    const columns = new Set(results[i + 1].results.map((row) => row.name));
    return required[table].filter((column) => !columns.has(column)).map((column) => `column ${table}.${column}`);
  });
  if (missing.length) {
    return fail(`Missing ${missing.join(", ")}. Review app/packages/accounts/migrations and apply the approved schema changes separately before redeploying. No migrations were run.`);
  }
  output.log("D1 schema preflight passed.");
  return 0;
}

if (import.meta.main) process.exitCode = preflightD1(process.env);
