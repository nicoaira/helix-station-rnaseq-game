import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { preflightD1 } from "./preflight-d1.mjs";

const env = {
  HELIX_D1_ID: "00000000-0000-0000-0000-000000000001",
  CLOUDFLARE_ACCOUNT_ID: "00000000000000000000000000000002",
  CLOUDFLARE_API_TOKEN: "mock-ci-token",
};

function check(run, vars = env) {
  const messages = [];
  const status = preflightD1(vars, run, {
    log: (message) => messages.push(message),
    error: (message) => messages.push(message),
  });
  return { status, log: messages.join("\n") };
}

function withMigrations(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const migrations = new URL("../packages/accounts/migrations/", import.meta.url);
  for (const file of readdirSync(migrations).filter((file) => file.endsWith(".sql")).sort()) {
    db.exec(readFileSync(new URL(file, migrations), "utf8"));
  }
  return db;
}

function mockCf(db) {
  db.exec("PRAGMA query_only = ON");
  return (cmd, args, options) => {
    assert.equal(cmd, "pnpm");
    assert.deepEqual(args.slice(0, -1), ["exec", "cf", "d1", "query", env.HELIX_D1_ID, "--quiet", "--batch"]);
    assert.deepEqual(options.env, env);
    const results = JSON.parse(args.at(-1)).map(({ sql }) => ({ success: true, results: db.prepare(sql).all() }));
    return { status: 0, stdout: JSON.stringify(results) };
  };
}

test("passes on a database with all account migrations applied", (t) => {
  assert.deepEqual(check(mockCf(withMigrations(t))), { status: 0, log: "D1 schema preflight passed." });
});

test("blocks schema drift and reports missing tables and columns", (t) => {
  const db = withMigrations(t);
  db.exec(`
    DROP TABLE checkpoint_jumps;
    CREATE VIEW checkpoint_jumps AS SELECT id AS account, id, save AS checkpoint FROM accounts;
    ALTER TABLE accounts RENAME COLUMN save TO old_save;
  `);
  // The replacement view still exposes all expected columns; it is not a table.
  const { status, log } = check(mockCf(db));
  assert.equal(status, 1);
  assert.match(log, /column accounts\.save, table checkpoint_jumps/);
  assert.match(log, /app\/packages\/accounts\/migrations/);
  assert.match(log, /No migrations were run/);
});

test("rejects missing deployment settings before invoking cf", () => {
  const notCalled = () => assert.fail("must not run cf without deployment settings");
  assert.match(check(notCalled, { ...env, HELIX_D1_ID: "invalid" }).log, /Set HELIX_D1_ID/);
  assert.match(check(notCalled, { ...env, CLOUDFLARE_ACCOUNT_ID: "" }).log, /Set CLOUDFLARE_ACCOUNT_ID/);
  assert.match(check(notCalled, { ...env, CLOUDFLARE_API_TOKEN: "" }).log, /D1 Read access/);
});

test("fails closed and never echoes raw process or API output", (t) => {
  const sensitive = Object.values(env).join(" ");
  const valid = mockCf(withMigrations(t));
  const failedStatement = (cmd, args, options) => {
    const results = JSON.parse(valid(cmd, args, options).stdout);
    results[1] = { ...results[1], success: false, error: sensitive };
    return { status: 0, stdout: JSON.stringify(results) };
  };
  for (const run of [
    () => ({ status: 1, stderr: sensitive, stdout: sensitive }),
    () => ({ status: null, error: new Error(sensitive) }),
    () => ({ status: 0, stdout: sensitive }),
    () => ({ status: 0, stdout: "[]" }),
    failedStatement,
  ]) {
    const { status, log } = check(run);
    assert.equal(status, 1);
    assert.match(log, /preflight failed: .*D1 Read access/);
    for (const value of Object.values(env)) assert.ok(!log.includes(value));
  }
});
