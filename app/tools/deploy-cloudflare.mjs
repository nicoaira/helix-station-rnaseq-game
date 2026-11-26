import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";

const args = process.argv.slice(2);
if (args.some((arg) => arg !== "--dry-run")) throw new Error("Usage: pnpm deploy:cloudflare [--dry-run]");
const dry = args.includes("--dry-run");
const app = fileURLToPath(new URL("../", import.meta.url));
const client = join(app, "packages/client");
const database = process.env.HELIX_D1_ID ?? "";
const names = ["TTT_GOOGLE_CLIENT_ID", "TTT_GOOGLE_CLIENT_SECRET", "TTT_ADMIN_EMAIL"];
if (!dry && !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(database)) {
  throw new Error("Set HELIX_D1_ID to the Cloudflare D1 UUID after applying the account migration.");
}

const deploymentEnv = {
  ...process.env,
  HELIX_ATTACH_DOMAIN: "1",
};
delete deploymentEnv.HELIX_PUBLIC_URL;
const command = ["exec", "cf", "deploy", "--mode", "cloudflare"];
if (dry) {
  command.push("--dry-run");
  process.exitCode = spawnSync("pnpm", command, { cwd: client, env: deploymentEnv, stdio: "inherit" }).status ?? 1;
} else {
  const localEnv = parseEnv(readFileSync(join(app, ".env"), "utf8"));
  const secrets = Object.fromEntries(names.map((name) => {
    const value = localEnv[name];
    if (!value?.trim()) throw new Error(`Set ${name} in app/.env before deploying.`);
    // The CLI lets process variables override the secrets file.
    delete deploymentEnv[name];
    return [name, value];
  }));
  const directory = mkdtempSync(join(tmpdir(), "helix-cf-"));
  try {
    const secretFile = join(directory, "secrets.json");
    writeFileSync(secretFile, JSON.stringify(secrets), { mode: 0o600, flag: "wx" });
    command.push("--secrets-file", secretFile, "--no-provision");
    process.exitCode = spawnSync("pnpm", command, { cwd: client, env: deploymentEnv, stdio: "inherit" }).status ?? 1;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
