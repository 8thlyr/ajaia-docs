import { defineConfig, devices } from "@playwright/test";

// CI points E2E_BASE_URL at the local production build.
export default defineConfig({
  testDir: "test/e2e",
  timeout: 60_000,
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:3410", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
