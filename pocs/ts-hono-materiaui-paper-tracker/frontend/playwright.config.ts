import { defineConfig } from "@playwright/test";

const backendPort = 3101;
const frontendPort = 5273;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  workers: 1,
  use: { baseURL: `http://localhost:${frontendPort}`, headless: true, viewport: { width: 1280, height: 900 } },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: [
    {
      command: "bun run src/index.ts",
      cwd: "../backend",
      env: { PORT: String(backendPort) },
      url: `http://localhost:${backendPort}/api/health`,
      reuseExistingServer: false,
    },
    {
      command: "bun ./node_modules/vite/bin/vite.js",
      env: { FRONTEND_PORT: String(frontendPort), BACKEND_PORT: String(backendPort) },
      url: `http://localhost:${frontendPort}`,
      reuseExistingServer: false,
    },
  ],
});
