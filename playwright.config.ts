import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";
import { AUTH_STATE } from "./e2e/support/auth";

// End-to-end tests drive the real app in a browser. Unit tests live in Vitest (vitest.config.mts).
// Local runs read E2E_* values from .env; CI passes them as environment variables.
loadEnv({ quiet: true });

const isCI = Boolean(process.env.CI);
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

// CI installs Playwright's own Chromium. Locally we default to the installed Edge, like `pnpm ui:check`,
// so no browser download is needed. Set E2E_BROWSER_CHANNEL (chrome, msedge, chromium) to override.
const channel = process.env.E2E_BROWSER_CHANNEL ?? (isCI ? undefined : "msedge");

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // Every test signs in as the same demo user, so run them one at a time.
  workers: 1,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    locale: "en-US",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
      use: { ...devices["Desktop Chrome"], channel },
    },
    {
      name: "chromium",
      testMatch: /.*\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], channel, storageState: AUTH_STATE },
    },
  ],
  webServer: {
    // CI builds first and serves the production build; locally reuse a running dev server or start one.
    command: isCI ? "pnpm start" : "pnpm dev",
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 180_000,
    stdout: "ignore",
    stderr: "pipe",
  },
});
