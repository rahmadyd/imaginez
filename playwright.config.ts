import { defineConfig, devices } from "@playwright/test";

const worker = process.env.LDR_WORKER === "1";
const origin = worker ? "http://127.0.0.1:8787" : "http://localhost:3000";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: origin,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: {
          args: [
            "--use-fake-device-for-media-stream",
            "--use-fake-ui-for-media-stream",
          ],
        },
      },
    },
  ],
  webServer: {
    command: worker
      ? "pnpm exec wrangler dev --local --port 8787 --show-interactive-dev-session=false"
      : "pnpm dev",
    url: origin,
    reuseExistingServer: !process.env.CI,
  },
});
