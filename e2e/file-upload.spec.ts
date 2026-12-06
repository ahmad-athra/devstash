import { expect, test, type Page } from "@playwright/test";

// Uploads go to a real S3 bucket, which CI does not have configured yet.
test.skip(!process.env.FILEBASE_BUCKET, "FILEBASE_BUCKET is not set, so file uploads cannot run here");

// 1x1 transparent PNG
const PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

async function expectToast(page: Page, text: string): Promise<void> {
  const toast = page.getByText(text, { exact: true });
  await expect(toast).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(toast).toBeHidden();
}

// Deletes a leftover test item through the UI, from its type list. Used only for cleanup.
async function deleteItemIfPresent(page: Page, listPath: string, title: string): Promise<void> {
  await page.goto(listPath);
  const card = page.getByRole("heading", { name: title, exact: true });
  if ((await card.count()) === 0) return;

  await card.first().click();
  const drawer = page.getByRole("dialog", { name: title });
  await drawer.getByRole("button", { name: "Delete item" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(drawer).toBeHidden();
}

async function readDownload(download: { createReadStream(): Promise<NodeJS.ReadableStream | null> }): Promise<Buffer> {
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream ?? []) chunks.push(Buffer.from(chunk as Buffer));
  return Buffer.concat(chunks);
}

test.describe("file and image upload", () => {
  let live: { listPath: string; title: string } | null = null;

  test.afterEach(async ({ page }) => {
    if (!live) return;
    await deleteItemIfPresent(page, live.listPath, live.title);
    live = null;
  });

  test("uploads an image, previews, downloads and deletes it", async ({ page }) => {
    const stamp = Date.now();
    const fileName = `e2e-image-${stamp}.png`;
    const title = `E2E image ${stamp}`;
    const itemRequests: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname === "/api/items" && r.method() === "POST") itemRequests.push(r.url());
    });

    await test.step("pick the image: it is previewed but nothing is stored yet", async () => {
      await page.goto("/items/images");
      await page.getByRole("button", { name: "Add item" }).click();

      const dialog = page.getByRole("dialog", { name: "New image" });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Create Item" })).toBeDisabled();

      await dialog.locator('input[type="file"]').setInputFiles({ name: fileName, mimeType: "image/png", buffer: PNG_BYTES });
      await expect(dialog.getByText("Ready to upload", { exact: true })).toBeVisible();
      await expect(dialog.getByRole("img", { name: `Preview of ${fileName}` })).toBeVisible();
      await expect(dialog.getByRole("textbox", { name: "Title" })).toHaveValue(/e2e-image-\d+/);
      await dialog.getByRole("textbox", { name: "Title" }).fill(title);
      expect(itemRequests).toEqual([]);
    });

    await test.step("create uploads the file together with the item", async () => {
      const dialog = page.getByRole("dialog", { name: "New image" });
      const createButton = dialog.getByRole("button", { name: "Create Item" });
      await expect(createButton).toBeEnabled();
      const created = page.waitForResponse((r) => new URL(r.url()).pathname === "/api/items" && r.request().method() === "POST");
      await createButton.click();
      live = { listPath: "/items/images", title };
      expect((await created).ok()).toBe(true);

      await expectToast(page, `Created "${title}"`);
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    });

    await test.step("the gallery card shows the loaded thumbnail and opens the drawer", async () => {
      const thumbResponse = page.waitForResponse((r) => /\/api\/items\/[^/]+\/file\?variant=thumb/.test(r.url()));
      await page.reload();

      const response = await thumbResponse;
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("image/webp");

      // No drawer is open yet, so this is the gallery card's thumbnail
      const cardImage = page.getByRole("img", { name: title, exact: true });
      await expect(cardImage).toHaveCount(1);
      await expect(cardImage).toHaveAttribute("src", /variant=thumb/);
      await expect.poll(() => cardImage.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);

      await cardImage.click();
      const drawer = page.getByRole("dialog", { name: title });
      await expect(drawer).toBeVisible();
    });

    await test.step("the drawer shows the WebP thumbnail", async () => {
      const drawer = page.getByRole("dialog", { name: title });
      const image = drawer.getByRole("img", { name: title });
      await expect(image).toBeVisible();
      await expect(image).toHaveAttribute("src", /variant=thumb/);
      await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    });

    await test.step("download the file", async () => {
      const drawer = page.getByRole("dialog", { name: title });
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        drawer.getByRole("button", { name: `Download ${fileName}` }).click(),
      ]);
      expect(download.suggestedFilename()).toBe(fileName);
      expect((await readDownload(download)).equals(PNG_BYTES)).toBe(true);
    });

    await test.step("delete it", async () => {
      const drawer = page.getByRole("dialog", { name: title });
      await drawer.getByRole("button", { name: "Delete item" }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
      await expectToast(page, `Deleted "${title}"`);
      await expect(drawer).toBeHidden();
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeHidden();
      live = null;
    });
  });

  test("uploads a markdown file, downloads and deletes it", async ({ page }) => {
    const stamp = Date.now();
    const fileName = `e2e-notes-${stamp}.md`;
    const title = `E2E file ${stamp}`;
    const body = Buffer.from(`# E2E notes ${stamp}\n\nHello from the upload test.\n`);

    await test.step("pick and create the file", async () => {
      await page.goto("/items/files");
      await page.getByRole("button", { name: "Add item" }).click();

      const dialog = page.getByRole("dialog", { name: "New file" });
      await expect(dialog).toBeVisible();
      await dialog.locator('input[type="file"]').setInputFiles({ name: fileName, mimeType: "text/markdown", buffer: body });
      await expect(dialog.getByText("Ready to upload", { exact: true })).toBeVisible();

      await dialog.getByRole("textbox", { name: "Title" }).fill(title);
      await dialog.getByRole("button", { name: "Create Item" }).click();
      live = { listPath: "/items/files", title };

      await expectToast(page, `Created "${title}"`);
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    });

    await test.step("download it from the drawer", async () => {
      await page.getByRole("heading", { name: title, exact: true }).click();
      const drawer = page.getByRole("dialog", { name: title });
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        drawer.getByRole("button", { name: `Download ${fileName}` }).click(),
      ]);
      expect(download.suggestedFilename()).toBe(fileName);
      expect((await readDownload(download)).equals(body)).toBe(true);
    });

    await test.step("delete it", async () => {
      const drawer = page.getByRole("dialog", { name: title });
      await drawer.getByRole("button", { name: "Delete item" }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
      await expectToast(page, `Deleted "${title}"`);
      await expect(drawer).toBeHidden();
      live = null;
    });
  });

  test("rejects files that do not match their type", async ({ page }) => {
    const itemRequests: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname === "/api/items" && r.method() === "POST") itemRequests.push(r.url());
    });
    await page.goto("/items/images");
    await page.getByRole("button", { name: "Add item" }).click();
    const dialog = page.getByRole("dialog", { name: "New image" });
    const input = dialog.locator('input[type="file"]');
    const mismatch = "The file content doesn't match its type";

    await test.step("a wrong extension is rejected right away", async () => {
      await input.setInputFiles({ name: "notes.exe", mimeType: "application/octet-stream", buffer: Buffer.from("MZ") });
      await expect(dialog.getByText("Images must be one of: .png, .jpg, .jpeg, .gif, .webp, .svg")).toBeVisible();
      await expect(dialog.getByText("Can't be saved")).toBeVisible();
      await expect(dialog.getByRole("button", { name: "Create Item" })).toBeDisabled();
      await expect(dialog.getByRole("img", { name: "Preview of notes.exe" })).toHaveCount(0);
      await expect(dialog.getByRole("textbox", { name: "Title" })).not.toHaveValue("notes");
      expect(itemRequests).toEqual([]);
    });

    await test.step("content that does not match the extension is rejected by the server on Create", async () => {
      await dialog.getByRole("button", { name: "Remove file" }).click();
      await input.setInputFiles({ name: "fake.png", mimeType: "image/png", buffer: Buffer.from("this is plain text, not a PNG") });
      await expect(dialog.getByText("Ready to upload", { exact: true })).toBeVisible();
      await dialog.getByRole("textbox", { name: "Title" }).fill(`E2E fake ${Date.now()}`);
      expect(itemRequests).toEqual([]);

      const createButton = dialog.getByRole("button", { name: "Create Item" });
      await expect(createButton).toBeEnabled();
      await createButton.click();

      await expect(dialog.getByText(mismatch)).toBeVisible();
      await expect(dialog.getByText("Can't be saved")).toBeVisible();
      await expect(page.getByText(mismatch)).toHaveCount(2); // inline error + toast
      expect(itemRequests).toHaveLength(1);
      await expect(dialog).toBeVisible();
    });
  });
});
