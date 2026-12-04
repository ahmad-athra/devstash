import { existsSync } from "node:fs";
import { expect, test as setup } from "@playwright/test";
import { AUTH_STATE, E2E_EMAIL, getE2EPassword } from "./support/auth";

// Signs in once through the real form and saves the session for every other test.
setup("sign in as the demo user", async ({ browser, page }) => {
  // Reuse a saved session while it is still valid, so repeated local runs don't hit the sign-in rate limiter.
  if (existsSync(AUTH_STATE)) {
    const saved = await browser.newContext({ storageState: AUTH_STATE });
    const check = await saved.newPage();
    await check.goto("/dashboard");
    const stillSignedIn = !check.url().includes("/sign-in");
    await saved.close();
    if (stillSignedIn) return;
  }

  await page.goto("/sign-in");
  await page.getByRole("textbox", { name: "Email address" }).fill(E2E_EMAIL);
  await page.getByRole("textbox", { name: "Password" }).fill(getE2EPassword());
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await page.waitForURL(/\/dashboard/);
  await expect(page.getByRole("button", { name: "Add item" })).toBeVisible();

  await page.context().storageState({ path: AUTH_STATE });
});
