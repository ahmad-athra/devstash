import { expect, test, type Page } from "@playwright/test";

const DESCRIPTION = "Created by the e2e CRUD test";
const CONTENT = "const greet = (name: string) => `Hello, ${name}!`;";
const TAG = "e2e";
const FILE_NAME = "greet.ts";

// The visible sidebar snippet count badge ("Count: 5 snippet items"); the layout also renders a hidden copy.
function snippetBadge(page: Page, count?: number) {
  const label = count === undefined ? /^Count: \d+ snippet items$/ : `Count: ${count} snippet items`;
  return page.getByLabel(label, { exact: true }).filter({ visible: true });
}

async function snippetCount(page: Page): Promise<number> {
  const badge = snippetBadge(page);
  await expect(badge).toBeVisible();
  const label = (await badge.getAttribute("aria-label")) ?? "";
  return Number(label.match(/\d+/)?.[0]);
}

// Checks a toast, then waits for it to close. Toasts show top-right, over the drawer's header buttons, and pause
// while hovered, so move the pointer away first or the toast keeps covering the next button we click.
async function expectToast(page: Page, text: string): Promise<void> {
  const toast = page.getByText(text, { exact: true });
  await expect(toast).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(toast).toBeHidden();
}

// Deletes a leftover test item through the UI, from the snippets list. Used only for cleanup.
async function deleteSnippetIfPresent(page: Page, title: string): Promise<void> {
  await page.goto("/items/snippets");
  const card = page.getByRole("heading", { name: title, exact: true });
  if ((await card.count()) === 0) return;

  await card.first().click();
  const drawer = page.getByRole("dialog", { name: title });
  await drawer.getByRole("button", { name: "Delete item" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(drawer).toBeHidden();
}

// Deletes a leftover link item through the UI, from the links list. Used only for cleanup.
async function deleteLinkIfPresent(page: Page, title: string): Promise<void> {
  await page.goto("/items/links");
  const card = page.getByRole("heading", { name: title, exact: true });
  if ((await card.count()) === 0) return;

  await card.first().click();
  const drawer = page.getByRole("dialog", { name: title });
  await drawer.getByRole("button", { name: "Delete item" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(drawer).toBeHidden();
}

test.describe("link card", () => {
  let liveTitle: string | null = null;

  test.afterEach(async ({ page }) => {
    if (!liveTitle) return;
    await deleteLinkIfPresent(page, liveTitle);
    liveTitle = null;
  });

  test("opens the link in a new tab without opening the drawer", async ({ page, baseURL }) => {
    const title = `E2E link ${Date.now()}`;
    const url = `${baseURL}/login`;

    await test.step("create a link from the Add item dialog", async () => {
      await page.goto("/items/links");
      await page.getByRole("button", { name: "Add item" }).click();

      const dialog = page.getByRole("dialog", { name: "New link" });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("textbox", { name: "Title" }).fill(title);
      await dialog.getByRole("textbox", { name: "URL" }).fill(url);
      await dialog.getByRole("button", { name: "Create Item" }).click();
      liveTitle = title;

      await expectToast(page, `Created "${title}"`);
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    });

    await test.step("Open link opens a popup to the URL and not the drawer", async () => {
      const card = page.locator("[data-item-card]").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
      const [popup] = await Promise.all([
        page.waitForEvent("popup"),
        card.getByRole("link", { name: `Open ${title} in a new tab` }).click(),
      ]);
      await popup.waitForURL((u) => u.href.startsWith(url));
      await popup.close();
      await expect(page.getByRole("dialog", { name: title })).toBeHidden();
    });
  });
});

test.describe("item CRUD", () => {
  // Title of the test item while it exists in the database, so a failed run can clean up after itself.
  let liveTitle: string | null = null;

  test.afterEach(async ({ page }) => {
    if (!liveTitle) return;
    await deleteSnippetIfPresent(page, liveTitle);
    liveTitle = null;
  });

  test("creates, edits and deletes a snippet", async ({ page }) => {
    const title = `E2E snippet ${Date.now()}`;
    const editedTitle = `${title} (edited)`;
    let countBefore = 0;

    await test.step("create a snippet from the Add item dialog", async () => {
      await page.goto("/dashboard");
      countBefore = await snippetCount(page);
      await page.getByRole("button", { name: "Add item" }).click();

      const dialog = page.getByRole("dialog", { name: "New snippet" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Create Item" })).toBeDisabled();

      await dialog.getByRole("textbox", { name: "Title" }).fill(title);
      await dialog.getByRole("textbox", { name: "Description" }).fill(DESCRIPTION);
      await dialog.getByRole("textbox", { name: "File name" }).fill(FILE_NAME);
      // Content is a Monaco code editor: focus its text area and insert the text in one go
      // (typing key by key would trigger its bracket / quote auto-closing)
      await dialog.getByRole("textbox", { name: "Content" }).focus();
      await page.keyboard.insertText(CONTENT);
      await expect(dialog.getByRole("group", { name: "Content code editor" })).toContainText("const greet");
      await dialog.getByRole("combobox", { name: "Language" }).click();
      await page.getByRole("option", { name: "TypeScript", exact: true }).click();
      await dialog.getByRole("textbox", { name: "Tags" }).fill(TAG);
      await dialog.getByRole("textbox", { name: "Tags" }).press("Enter");
      await expect(dialog.getByText(`#${TAG}`)).toBeVisible();

      await dialog.getByRole("button", { name: "Create Item" }).click();
      liveTitle = title;

      await expectToast(page, `Created "${title}"`);
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await expect(snippetBadge(page, countBefore + 1)).toBeVisible();
    });

    await test.step("open it in the drawer and see the saved fields", async () => {
      await page.getByRole("heading", { name: title, exact: true }).click();

      const drawer = page.getByRole("dialog", { name: title });
      await expect(drawer.getByText(DESCRIPTION)).toBeVisible();
      const editor = drawer.getByRole("group", { name: "Content code editor" });
      await expect(editor).toContainText("const greet");
      await expect(editor.getByText(FILE_NAME, { exact: true })).toBeVisible();
      await expect(drawer.getByText("TypeScript", { exact: true })).toBeVisible();
      await expect(drawer.getByText(`#${TAG}`)).toBeVisible();
    });

    await test.step("export the code as a PNG image", async () => {
      const drawer = page.getByRole("dialog", { name: title });
      await drawer.getByRole("button", { name: "Export as image" }).click();

      const exportDialog = page.getByRole("dialog", { name: "Code image" });
      await expect(exportDialog.getByRole("img", { name: "Image preview" })).toContainText("const greet");
      await exportDialog.getByRole("group", { name: "Format" }).getByRole("button", { name: "PNG" }).click();
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        exportDialog.getByRole("button", { name: "Download PNG" }).click(),
      ]);
      expect(download.suggestedFilename()).toBe("greet.png");

      await page.keyboard.press("Escape");
      await expect(exportDialog).toBeHidden();
      await expect(drawer).toBeVisible();
    });

    await test.step("edit the title", async () => {
      const drawer = page.getByRole("dialog", { name: title });
      await drawer.getByRole("button", { name: "Edit item" }).click();
      await drawer.getByRole("textbox", { name: "Title" }).fill(editedTitle);
      await drawer.getByRole("button", { name: "Save" }).click();
      liveTitle = editedTitle;

      await expectToast(page, "Item saved");
      const editedDrawer = page.getByRole("dialog", { name: editedTitle });
      await expect(editedDrawer.getByRole("heading", { name: editedTitle })).toBeVisible();
      await expect(editedDrawer.getByRole("button", { name: "Edit item" })).toBeVisible();
      await expect(editedDrawer.getByText(DESCRIPTION)).toBeVisible();
    });

    await test.step("delete it after confirming", async () => {
      const drawer = page.getByRole("dialog", { name: editedTitle });
      await drawer.getByRole("button", { name: "Delete item" }).click();

      const confirm = page.getByRole("alertdialog", { name: "Delete this item?" });
      await expect(confirm).toContainText(editedTitle);
      await confirm.getByRole("button", { name: "Delete", exact: true }).click();

      await expectToast(page, `Deleted "${editedTitle}"`);
      await expect(drawer).toBeHidden();
      await expect(page.getByRole("heading", { name: editedTitle, exact: true })).toBeHidden();
      liveTitle = null;
    });

    await test.step("it stays deleted after a reload", async () => {
      await page.goto("/items/snippets");
      // The server-rendered count proves the page loaded fresh data before checking the item is gone.
      await expect(snippetBadge(page, countBefore)).toBeVisible();
      await expect(page.getByRole("heading", { name: editedTitle, exact: true })).toHaveCount(0);
      await expect(page.getByRole("heading", { name: title, exact: true })).toHaveCount(0);
    });
  });
});
