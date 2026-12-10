import http from "node:http";
import { expect, test, type Locator, type Page } from "@playwright/test";

// Uploads go to a real S3 bucket, which CI does not have configured yet.
test.skip(!process.env.FILEBASE_BUCKET, "FILEBASE_BUCKET is not set, so file uploads cannot run here");

// 1x1 transparent PNG
const PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

// A minimal one-page PDF; only the %PDF header matters to the upload checks.
function tinyPdf(): Buffer {
  return Buffer.from(
    "%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
      "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R/Size 4>>\n%%EOF\n",
  );
}

async function expectToast(page: Page, text: string): Promise<void> {
  const toast = page.getByText(text, { exact: true });
  await expect(toast).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(toast).toBeHidden();
}

// Deletes a leftover test item through the UI, from its type list. Used only for cleanup.
// File items are listed as rows showing the file name; other items as cards with a title heading.
async function deleteItemIfPresent(page: Page, listPath: string, title: string, fileName?: string): Promise<void> {
  await page.goto(listPath);
  const card = fileName ? fileRow(page, fileName).getByText(fileName, { exact: true }) : page.getByRole("heading", { name: title, exact: true });
  if ((await card.count()) === 0) return;

  await card.first().click();
  const drawer = page.getByRole("dialog", { name: title });
  await drawer.getByRole("button", { name: "Delete item" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(drawer).toBeHidden();
}

function fileRow(page: Page, fileName: string): Locator {
  return page.getByRole("listitem").filter({ hasText: fileName });
}

// Creates a file item through the Add item dialog and waits until its row is listed.
async function createFileItem(page: Page, file: { name: string; mimeType: string; buffer: Buffer }, title: string): Promise<void> {
  await page.goto("/items/files");
  await page.getByRole("button", { name: "Add item" }).click();

  const dialog = page.getByRole("dialog", { name: "New file" });
  await expect(dialog).toBeVisible();
  await dialog.locator('input[type="file"]').setInputFiles(file);
  await expect(dialog.getByText("Ready to upload", { exact: true })).toBeVisible();
  await dialog.getByRole("textbox", { name: "Title" }).fill(title);
  await dialog.getByRole("button", { name: "Create Item" }).click();
}

async function readDownload(download: { createReadStream(): Promise<NodeJS.ReadableStream | null> }): Promise<Buffer> {
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream ?? []) chunks.push(Buffer.from(chunk as Buffer));
  return Buffer.concat(chunks);
}

test.describe("file and image upload", () => {
  let live: { listPath: string; title: string; fileName?: string } | null = null;

  test.afterEach(async ({ page }) => {
    if (!live) return;
    await deleteItemIfPresent(page, live.listPath, live.title, live.fileName);
    live = null;
  });

  test("uploads an image, previews, downloads and deletes it", async ({ page }) => {
    const stamp = Date.now();
    const fileName = `e2e-image-${stamp}.png`;
    const title = `E2E image ${stamp}`;
    const description = `E2E image description ${stamp}`;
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
      await dialog.getByRole("textbox", { name: "Description" }).fill(description);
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

    await test.step("the card quick actions work without opening the drawer", async () => {
      await page.reload();
      const drawer = page.getByRole("dialog", { name: title });
      const card = page.locator("[data-item-card]").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
      await expect(card).toHaveCount(1);

      // A freshly created card shows relative time, with the exact date in the tooltip
      await expect(card.locator("time")).toHaveText(/just now|\d+ minutes? ago/);
      await expect(card.locator("time")).toHaveAttribute("title", /.+/);

      const info = card.getByRole("button", { name: "Show description" });
      await expect(info).toHaveAttribute("aria-pressed", "false");
      await info.click();
      const hide = card.getByRole("button", { name: "Hide description" });
      await expect(hide).toHaveAttribute("aria-pressed", "true");
      await expect(card.getByText(description)).toBeVisible();
      await hide.click();
      await expect(card.getByRole("button", { name: "Show description" })).toHaveAttribute("aria-pressed", "false");
      await expect(drawer).toBeHidden();

      const preview = page.getByRole("dialog", { name: fileName });
      await card.getByRole("button", { name: `Preview ${fileName} fullscreen` }).click();
      await expect(preview).toBeVisible();
      await expect(drawer).toBeHidden();
      await page.keyboard.press("Escape");
      await expect(preview).toBeHidden();
      await expect(drawer).toBeHidden();

      const [download] = await Promise.all([
        page.waitForEvent("download"),
        card.getByRole("button", { name: `Download ${fileName}` }).click(),
      ]);
      expect(download.suggestedFilename()).toBe(fileName);
      expect((await readDownload(download)).equals(PNG_BYTES)).toBe(true);
      await expect(drawer).toBeHidden();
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

  test("lists a markdown file as a row, downloads and previews it, then deletes it", async ({ page }) => {
    const stamp = Date.now();
    const fileName = `e2e-notes-${stamp}.md`;
    const title = `E2E file ${stamp}`;
    const heading = `E2E notes ${stamp}`;
    const body = Buffer.from(`# ${heading}\n\nHello from the upload test.\n`);
    const row = fileRow(page, fileName);
    const drawer = page.getByRole("dialog", { name: title });
    const preview = page.getByRole("dialog", { name: fileName });

    await test.step("pick and create the file", async () => {
      live = { listPath: "/items/files", title, fileName };
      await createFileItem(page, { name: fileName, mimeType: "text/markdown", buffer: body }, title);

      const dialog = page.getByRole("dialog", { name: "New file" });
      await expectToast(page, `Created "${title}"`);
      await expect(dialog).toBeHidden();
    });

    await test.step("the file is listed as a row with its file name", async () => {
      await expect(row).toHaveCount(1);
      await expect(row.getByText(fileName, { exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { name: title, exact: true })).toHaveCount(0);
    });

    await test.step("the row Download button downloads without opening the drawer", async () => {
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        row.getByRole("button", { name: `Download ${fileName}` }).click(),
      ]);
      expect(download.suggestedFilename()).toBe(fileName);
      expect((await readDownload(download)).equals(body)).toBe(true);
      await expect(drawer).toBeHidden();
    });

    await test.step("the row Preview button renders the Markdown without opening the drawer", async () => {
      await row.getByRole("button", { name: `Preview ${fileName}` }).click();
      await expect(preview).toBeVisible();
      await expect(preview.getByRole("heading", { name: heading })).toBeVisible();
      await expect(drawer).toBeHidden();

      await page.keyboard.press("Escape");
      await expect(preview).toBeHidden();
      await expect(drawer).toBeHidden();
    });

    await test.step("clicking the row opens the drawer", async () => {
      await row.getByText(fileName, { exact: true }).click();
      await expect(drawer).toBeVisible();
    });

    await test.step("the drawer download works", async () => {
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        drawer.getByRole("button", { name: `Download ${fileName}` }).click(),
      ]);
      expect(download.suggestedFilename()).toBe(fileName);
      expect((await readDownload(download)).equals(body)).toBe(true);
    });

    await test.step("the drawer preview opens the same view and Escape closes only the preview", async () => {
      await drawer.getByRole("button", { name: `Preview ${fileName}` }).click();
      await expect(preview).toBeVisible();
      await expect(preview.getByRole("heading", { name: heading })).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(preview).toBeHidden();
      await expect(drawer).toBeVisible();
    });

    await test.step("delete it", async () => {
      await drawer.getByRole("button", { name: "Delete item" }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
      await expectToast(page, `Deleted "${title}"`);
      await expect(drawer).toBeHidden();
      await expect(row).toHaveCount(0);
      live = null;
    });
  });

  test("opens a PDF preview in a new tab served inline", async ({ page, context }) => {
    const stamp = Date.now();
    const fileName = `e2e-doc-${stamp}.pdf`;
    const title = `E2E pdf ${stamp}`;
    const row = fileRow(page, fileName);

    await test.step("create the PDF file", async () => {
      live = { listPath: "/items/files", title, fileName };
      await createFileItem(page, { name: fileName, mimeType: "application/pdf", buffer: tinyPdf() }, title);
      await expectToast(page, `Created "${title}"`);
      await expect(row).toHaveCount(1);
    });

    await test.step("the preview link opens a new tab with an inline PDF response", async () => {
      const link = row.getByRole("link", { name: `Preview ${fileName} in a new tab` });
      // Listen on the context before clicking: the new tab's navigation can finish before the page event arrives
      const responsePromise = context.waitForEvent("response", (r) => /\/api\/items\/[^/]+\/file\?preview=1/.test(r.url()));
      const [newPage, response] = await Promise.all([context.waitForEvent("page"), responsePromise, link.click()]);

      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("application/pdf");
      expect(response.headers()["content-disposition"]).toMatch(/^inline/);
      await newPage.close();
      await expect(page.getByRole("dialog", { name: title })).toBeHidden();
    });

    await test.step("delete it", async () => {
      await row.getByText(fileName, { exact: true }).click();
      const drawer = page.getByRole("dialog", { name: title });
      await drawer.getByRole("button", { name: "Delete item" }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
      await expectToast(page, `Deleted "${title}"`);
      await expect(row).toHaveCount(0);
      live = null;
    });
  });

  test("rejects an upload without a Content-Length and creates nothing", async ({ context }) => {
    const stamp = Date.now();
    const title = `E2E chunked ${stamp}`;
    const baseURL = new URL(process.env.E2E_BASE_URL ?? "http://localhost:3000");
    const cookie = (await context.cookies(baseURL.origin)).map((c) => `${c.name}=${c.value}`).join("; ");
    const boundary = `----e2e${stamp}`;
    const parts = [
      `--${boundary}\r\nContent-Disposition: form-data; name="data"\r\n\r\n${JSON.stringify({ title, typeName: "image" })}\r\n`,
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="chunked.png"\r\nContent-Type: image/png\r\n\r\n`,
    ];

    // Playwright's request context always sets Content-Length, so send a chunked
    // (Transfer-Encoding) request with node:http, reusing the signed-in cookies.
    const status = await test.step("send a chunked upload", () =>
      new Promise<{ status: number; body: string }>((resolve, reject) => {
        const req = http.request(
          {
            hostname: baseURL.hostname,
            port: baseURL.port,
            path: "/api/items",
            method: "POST",
            headers: { cookie, "content-type": `multipart/form-data; boundary=${boundary}`, "transfer-encoding": "chunked" },
          },
          (res) => {
            let body = "";
            res.on("data", (chunk: Buffer) => (body += chunk.toString()));
            res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
          },
        );
        req.on("error", reject);
        req.write(parts[0]);
        req.write(parts[1]);
        req.write(PNG_BYTES);
        req.end(`\r\n--${boundary}--\r\n`);
      }),
    );

    await test.step("the server answers 411 with a JSON error", async () => {
      expect(status.status).toBe(411);
      expect(JSON.parse(status.body)).toEqual({ error: expect.any(String) });
    });

    await test.step("no item was created", async () => {
      const page = await context.newPage();
      await page.goto("/items/images");
      await expect(page.getByRole("button", { name: "Add item" })).toBeVisible();
      await expect(page.getByText(title)).toHaveCount(0);
      await page.close();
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
