import { defineConfig } from "@playwright/test";

// TTT_E2E_PORT lets parallel worktrees run e2e without sharing a server.
const port = Number(process.env.TTT_E2E_PORT ?? 5199);

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  outputDir: "e2e/artifacts/results",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 1280, height: 720 },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `pnpm --filter @ttt/client exec vite --mode e2e --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
