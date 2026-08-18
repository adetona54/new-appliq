import { defineConfig, devices } from "@playwright/test";
import { homedir } from "node:os";
import { join } from "node:path";

// Responsive smoke suite — the first UI testing in the repo (CLAUDE.md §6a
// said to add it when a feature first needed it; the mobile design pass is
// that feature). Enforces the invariant the pass introduced: **no horizontal
// overflow at phone widths on any route**, bottom nav <sm: / capsule ≥sm:,
// and the pipeline's two presentations.
//
// Run: npx playwright test
// Reuses a dev server on :3000 if one is already running; otherwise starts
// one. Auth is done once by e2e/auth.setup.ts (demo user) into storageState.

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
const storageState = join(homedir(), ".appliq-playwright-state.json");

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL,
    screenshot: "only-on-failure",
    trace: "off",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "phone",
      testMatch: /responsive\.spec\.ts/,
      use: { ...devices["Pixel 7"], storageState },
      dependencies: ["setup"],
    },
    {
      name: "desktop",
      testMatch: /responsive\.spec\.ts/,
      use: { viewport: { width: 1280, height: 800 }, storageState },
      dependencies: ["setup"],
    },
  ],
  webServer: {
    // Port pinned so a silent fallback to another port can never happen —
    // if 3000 is occupied by anything other than a healthy server, this
    // fails fast with a clear error instead of ghost-waiting on the wrong
    // port (a lesson from the build-clobber incident).
    command: "npm run dev -- --port 3000",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
