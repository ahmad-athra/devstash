import { expect, test } from "@playwright/test";

// The password route allows 5 requests / 15 min per user, so this spec sends one request
// and never changes the shared E2E password (the current password used here is always wrong).

test.describe("profile change password", () => {
  test("shows an error for a wrong current password", async ({ page }) => {
    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: "Change Password" })).toBeVisible();

    await page.getByLabel("Current Password").fill(`wrong-${Date.now()}`);
    await page.getByLabel("New Password").fill(`new-${Date.now()}`);

    const response = page.waitForResponse((r) => new URL(r.url()).pathname === "/api/user/password" && r.request().method() === "PATCH");
    await page.getByRole("button", { name: "Update Password" }).click();

    const res = await response;
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ success: false, error: "Invalid current password" });
    await expect(page.getByText("Invalid current password")).toBeVisible();
    await expect(page.getByText("Password successfully updated.")).toHaveCount(0);
    await expect(page.getByLabel("Current Password")).toHaveValue(/wrong-/);
  });
});
