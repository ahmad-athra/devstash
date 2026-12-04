import { expect, test, type Page } from "@playwright/test";

const HEADING = "E2E Markdown Heading";
const MARKDOWN = `# ${HEADING}\n\nSome **bold** text.\n\n\`\`\`mermaid\ngraph TD\n  A[Start] --> B[End]\n\`\`\`\n`;
const DIAGRAM_TIMEOUT = 20_000;

async function expectToast(page: Page, text: string): Promise<void> {
  const toast = page.getByText(text, { exact: true });
  await expect(toast).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(toast).toBeHidden();
}

// Deletes a leftover test note through the UI, from the notes list. Used only for cleanup.
async function deleteNoteIfPresent(page: Page, title: string): Promise<void> {
  await page.goto("/items/notes");
  const card = page.getByRole("heading", { name: title, exact: true });
  if ((await card.count()) === 0) return;

  await card.first().click();
  const drawer = page.getByRole("dialog", { name: title });
  await drawer.getByRole("button", { name: "Delete item" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(drawer).toBeHidden();
}

test.describe("markdown editor", () => {
  let liveTitle: string | null = null;

  test.afterEach(async ({ page }) => {
    if (!liveTitle) return;
    await deleteNoteIfPresent(page, liveTitle);
    liveTitle = null;
  });

  test("writes, previews, views and fullscreens a markdown note", async ({ page }) => {
    const title = `E2E note ${Date.now()}`;

    await test.step("write markdown in the New note dialog and preview it", async () => {
      await page.goto("/items/notes");
      await page.getByRole("button", { name: "Add item" }).click();

      const dialog = page.getByRole("dialog", { name: "New note" });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("textbox", { name: "Title" }).fill(title);

      const editor = dialog.getByRole("group", { name: "Content markdown editor" });
      await editor.getByRole("textbox", { name: "Content" }).fill(MARKDOWN);
      await editor.getByRole("tab", { name: "Preview" }).click();
      await expect(editor.getByRole("heading", { name: HEADING })).toBeVisible();
      await expect(editor.getByLabel("Mermaid diagram").locator("svg")).toBeVisible({ timeout: DIAGRAM_TIMEOUT });

      await dialog.getByRole("button", { name: "Create Item" }).click();
      liveTitle = title;
      await expectToast(page, `Created "${title}"`);
      await expect(dialog).toBeHidden();
    });

    await test.step("drawer view mode is read-only with a rendered diagram", async () => {
      await page.getByRole("heading", { name: title, exact: true }).click();
      const drawer = page.getByRole("dialog", { name: title });
      const editor = drawer.getByRole("group", { name: "Content markdown editor" });

      await expect(editor.getByRole("tab", { name: "Preview" })).toBeVisible();
      await expect(editor.getByRole("tab", { name: "Write" })).toHaveCount(0);
      await expect(editor.getByRole("heading", { name: HEADING })).toBeVisible();
      await expect(editor.getByLabel("Mermaid diagram").locator("svg")).toBeVisible({ timeout: DIAGRAM_TIMEOUT });
    });

    await test.step("edit mode fullscreen: resize with the keyboard and sync text back", async () => {
      const drawer = page.getByRole("dialog", { name: title });
      await drawer.getByRole("button", { name: "Edit item" }).click();

      const inline = drawer.getByRole("group", { name: "Content markdown editor" });
      await inline.getByRole("button", { name: "Fullscreen" }).click();

      const full = page.getByRole("dialog", { name: title }).last();
      await expect(full.getByRole("button", { name: "Exit fullscreen" })).toBeVisible();

      const separator = full.getByRole("separator", { name: "Resize editor and preview" });
      await expect(separator).toHaveAttribute("aria-valuenow", "50");
      await separator.focus();
      await separator.press("ArrowRight");
      await expect(separator).toHaveAttribute("aria-valuenow", "55");
      await separator.press("ArrowLeft");
      await expect(separator).toHaveAttribute("aria-valuenow", "50");
      await separator.press("Home");
      await expect(separator).toHaveAttribute("aria-valuenow", "20");
      await separator.press("End");
      await expect(separator).toHaveAttribute("aria-valuenow", "80");

      await full.getByRole("textbox", { name: "Content" }).press("Control+End");
      await page.keyboard.insertText("\nSynced from fullscreen");

      await page.keyboard.press("Escape");
      await expect(full.getByRole("button", { name: "Exit fullscreen" })).toBeHidden();
      await expect(drawer).toBeVisible();
      await expect(inline.getByRole("textbox", { name: "Content" })).toHaveValue(/Synced from fullscreen/);

      await drawer.getByRole("button", { name: "Cancel" }).click();
    });

    await test.step("Escape closes only the fullscreen view in view mode", async () => {
      const drawer = page.getByRole("dialog", { name: title });
      await drawer.getByRole("group", { name: "Content markdown editor" }).getByRole("button", { name: "Fullscreen" }).click();
      const exit = page.getByRole("button", { name: "Exit fullscreen" });
      await expect(exit).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(exit).toBeHidden();
      await expect(drawer).toBeVisible();
    });

    await test.step("delete the note", async () => {
      const drawer = page.getByRole("dialog", { name: title });
      await drawer.getByRole("button", { name: "Delete item" }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
      await expectToast(page, `Deleted "${title}"`);
      await expect(drawer).toBeHidden();
      liveTitle = null;
    });
  });
});
