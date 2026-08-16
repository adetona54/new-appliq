import { test as setup } from "@playwright/test";
import { homedir } from "node:os";
import { join } from "node:path";

// Sign in once as the seeded demo user and persist the session cookie for
// both browser projects. Requires `npm run db:seed` to have run.
const STATE_FILE = join(homedir(), ".appliq-playwright-state.json");

setup("authenticate as demo user", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("demo@appliq.app");
  await page.getByLabel("Password").fill("appliq-demo");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/sign-in"));
  await page.context().storageState({ path: STATE_FILE });
});
