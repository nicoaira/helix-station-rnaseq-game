import { bindings, defineConfig } from "cf/config";

const target = process.env.HELIX_DEPLOY_TARGET ?? "production";
if (target !== "production" && target !== "staging") throw new Error("Unknown Helix deployment target.");
const staging = target === "staging";
const domain = staging ? "stage.helixstation.quest" : "helixstation.quest";

export default defineConfig({
  worker: {
    name: staging ? "helix-station-stage" : "helix-station",
    entrypoint: "../accounts/src/worker.ts",
    compatibilityDate: "2026-11-25",
    domains: process.env.HELIX_ATTACH_DOMAIN === "1" ? [domain] : [],
    assets: { runWorkerFirst: ["/api/*"] },
    env: {
      ASSETS: bindings.assets(),
      ACCOUNTS: bindings.d1({
        name: staging ? "helix-station-stage-accounts" : "helix-station-accounts",
        id: process.env.HELIX_D1_ID,
        jurisdiction: "eu",
      }),
      TTT_PUBLIC_URL: bindings.text(process.env.HELIX_PUBLIC_URL ?? `https://${domain}`),
      TTT_GOOGLE_CLIENT_ID: bindings.secret(),
      TTT_GOOGLE_CLIENT_SECRET: bindings.secret(),
      TTT_ADMIN_EMAIL: bindings.secret(),
      ANTHROPIC_API_KEY: bindings.secret(),
      ANTHROPIC_WORKSPACE_ID: bindings.secret(),
      // K-mer's defaults; the instructor panel can change both (ADR-0027). Staging keeps a lower day for the class.
      HELPER_MAX_PER_STUDENT_PER_HOUR: bindings.text("30"),
      HELPER_MAX_PER_DAY: bindings.text(staging ? "100" : "600"),
    },
  },
});
