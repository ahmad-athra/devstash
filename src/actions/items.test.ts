import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { auth, updateItemQuery, deleteItemQuery, createItemQuery, deleteFiles, checkRateLimit } = vi.hoisted(() => ({
  checkRateLimit: vi.fn(),
  deleteFiles: vi.fn(),
  createItemQuery: vi.fn(),
  deleteItemQuery: vi.fn(),
  auth: vi.fn(),
  updateItemQuery: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/storage", () => ({ deleteFiles }));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit,
}));
vi.mock("@/lib/db/items", () => ({
  updateItem: updateItemQuery,
  deleteItem: deleteItemQuery,
  createItem: createItemQuery,
}));

import { createItem, deleteItem, updateItem } from "@/actions/items";
import type { Item } from "@/types/dashboard";

const validData = { title: "  New title ", tags: [" a ", "a", "b"] };

const NOW = new Date("2026-12-10T12:00:00.000Z");
const RATE_LIMITED_ERROR = "Too many attempts. Please try again in 1 minute.";

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  checkRateLimit.mockResolvedValue({ success: true, remaining: 59, reset: Date.now() });
});

function rateLimitUser() {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: NOW.getTime() + 30_000 });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("item write rate limit", () => {
  beforeEach(() => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    rateLimitUser();
  });

  it("stops updateItem before validating or touching the db", async () => {
    await expect(updateItem("item-1", validData)).resolves.toEqual({ success: false, error: RATE_LIMITED_ERROR });
    expect(checkRateLimit).toHaveBeenCalledWith("itemWrite", "user:user-1");
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("stops deleteItem before touching the db or storage", async () => {
    await expect(deleteItem("item-1")).resolves.toEqual({ success: false, error: RATE_LIMITED_ERROR });
    expect(checkRateLimit).toHaveBeenCalledWith("itemWrite", "user:user-1");
    expect(deleteItemQuery).not.toHaveBeenCalled();
    expect(deleteFiles).not.toHaveBeenCalled();
  });

  it("stops createItem before touching the db", async () => {
    await expect(createItem({ type: "note", title: "T", tags: [] })).resolves.toEqual({
      success: false,
      error: RATE_LIMITED_ERROR,
    });
    expect(checkRateLimit).toHaveBeenCalledWith("itemWrite", "user:user-1");
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("does not count unauthenticated calls", async () => {
    auth.mockResolvedValue(null);

    await updateItem("item-1", validData);

    expect(checkRateLimit).not.toHaveBeenCalled();
  });
});

describe("updateItem action", () => {
  it("rejects unauthenticated users without touching the db", async () => {
    auth.mockResolvedValue(null);

    const result = await updateItem("item-1", validData);

    expect(result).toEqual({ success: false, error: "You must be signed in to edit items" });
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("rejects sessions without a user id", async () => {
    auth.mockResolvedValue({ user: {} });

    const result = await updateItem("item-1", validData);

    expect(result.success).toBe(false);
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("returns Item not found for an invalid item id without touching the db", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });

    await expect(updateItem("", validData)).resolves.toEqual({ success: false, error: "Item not found" });
    await expect(updateItem("x".repeat(65), validData)).resolves.toEqual({ success: false, error: "Item not found" });
    await expect(updateItem(42 as unknown as string, validData)).resolves.toEqual({ success: false, error: "Item not found" });
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("rejects an unsupported language on update", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });

    const result = await updateItem("item-1", { title: "T", language: "klingon", tags: [] });

    expect(result).toEqual({
      success: false,
      error: "Choose a language from the list",
      fieldErrors: { language: ["Choose a language from the list"] },
    });
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("returns the first issue and field errors for invalid data", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });

    const result = await updateItem("item-1", { title: "  ", url: "nope", tags: [] });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Title is required");
    expect(result.data).toBeUndefined();
    if (!result.success) {
      expect(result.fieldErrors).toEqual({
        title: ["Title is required"],
        url: ["URL must be a valid URL"],
      });
    }
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("passes parsed (trimmed, deduped) data with the session user id", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    updateItemQuery.mockResolvedValue({ id: "item-1" });

    await updateItem("item-1", { ...validData, description: "  ", url: "" });

    expect(updateItemQuery).toHaveBeenCalledWith("item-1", "user-1", {
      title: "New title",
      description: null,
      url: null,
      tags: ["a", "b"],
    });
  });

  it("returns the updated item on success", async () => {
    const item = { id: "item-1", title: "New title" } as Item;
    auth.mockResolvedValue({ user: { id: "user-1" } });
    updateItemQuery.mockResolvedValue(item);

    await expect(updateItem("item-1", validData)).resolves.toEqual({ success: true, data: item });
  });

  it("returns 'Item not found' when the db returns null", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    updateItemQuery.mockResolvedValue(null);

    await expect(updateItem("item-1", validData)).resolves.toEqual({
      success: false,
      error: "Item not found",
    });
  });

  it("returns a friendly error when the db throws", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    updateItemQuery.mockRejectedValue(new Error("db down"));

    await expect(updateItem("item-1", validData)).resolves.toEqual({
      success: false,
      error: "Could not save the item. Please try again.",
    });
  });

  it("returns a friendly error when auth throws", async () => {
    auth.mockRejectedValue(new Error("boom"));

    const result = await updateItem("item-1", validData);

    expect(result).toEqual({ success: false, error: "Could not save the item. Please try again." });
  });
});

describe("deleteItem action", () => {
  it("rejects unauthenticated users without touching the db", async () => {
    auth.mockResolvedValue(null);

    const result = await deleteItem("item-1");

    expect(result).toEqual({ success: false, error: "You must be signed in to delete items" });
    expect(deleteItemQuery).not.toHaveBeenCalled();
  });

  it("rejects an empty id without touching the db", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });

    const result = await deleteItem("   ");

    expect(result).toEqual({ success: false, error: "Item id is required" });
    expect(deleteItemQuery).not.toHaveBeenCalled();
  });

  it("deletes the item scoped to the session user", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    deleteItemQuery.mockResolvedValue({ id: "item-1", fileKey: null });

    const result = await deleteItem(" item-1 ");

    expect(deleteItemQuery).toHaveBeenCalledWith("item-1", "user-1");
    expect(result).toEqual({ success: true, data: { id: "item-1" } });
    expect(deleteFiles).not.toHaveBeenCalled();
  });

  it("removes the stored file and its thumbnail", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    deleteItemQuery.mockResolvedValue({ id: "item-1", fileKey: "users/user-1/file/1-a.pdf" });

    const result = await deleteItem("item-1");

    expect(deleteFiles).toHaveBeenCalledWith(["users/user-1/file/1-a.pdf", "users/user-1/file/1-a.pdf.thumb.webp"]);
    expect(result).toEqual({ success: true, data: { id: "item-1" } });
  });

  it("still succeeds and logs when removing the stored file fails", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    deleteItemQuery.mockResolvedValue({ id: "item-1", fileKey: "k" });
    deleteFiles.mockRejectedValue(new Error("storage down"));

    const result = await deleteItem("item-1");

    expect(result).toEqual({ success: true, data: { id: "item-1" } });
    expect(console.error).toHaveBeenCalled();
  });

  it("returns not found for a missing or foreign item", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    deleteItemQuery.mockResolvedValue(null);

    const result = await deleteItem("item-1");

    expect(result).toEqual({ success: false, error: "Item not found" });
  });

  it("returns a generic error when the db throws", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    deleteItemQuery.mockRejectedValue(new Error("db down"));

    const result = await deleteItem("item-1");

    expect(result).toEqual({ success: false, error: "Could not delete the item. Please try again." });
  });
});

describe("createItem action", () => {
  const validCreate = { type: "snippet" as const, title: "  Hook ", content: "x", tags: [" a ", "a"] };

  it("rejects unauthenticated users without touching the db", async () => {
    auth.mockResolvedValue(null);

    await expect(createItem(validCreate)).resolves.toEqual({
      success: false,
      error: "You must be signed in to create items",
    });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("returns the first issue and field errors for invalid data", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });

    const result = await createItem({ type: "snippet", title: " ", tags: [""] });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Title is required");
    if (!result.success) {
      expect(result.fieldErrors).toEqual({
        title: ["Title is required"],
        tags: ["Tags cannot be empty"],
      });
    }
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("rejects a language outside the type's list", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });

    const result = await createItem({ type: "command", title: "C", language: "typescript", tags: [] });

    expect(result).toEqual({
      success: false,
      error: "Choose a language from the list",
      fieldErrors: { language: ["Choose a language from the list"] },
    });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("rejects too many tags", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    const tags = Array.from({ length: 21 }, (_, i) => `t${i}`);

    const result = await createItem({ type: "note", title: "N", tags });

    expect(result).toEqual({
      success: false,
      error: "An item can have at most 20 tags",
      fieldErrors: { tags: ["An item can have at most 20 tags"] },
    });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("rejects a link without a URL", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });

    const result = await createItem({ type: "link", title: "Docs", url: "", tags: [] });

    expect(result).toEqual({
      success: false,
      error: "URL is required",
      fieldErrors: { url: ["URL is required"] },
    });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it.each(["file", "image"] as const)("rejects %s items and points to the upload", async (type) => {
    auth.mockResolvedValue({ user: { id: "user-1" } });

    const result = await createItem({ type, title: "F", tags: [] });

    expect(result).toEqual({
      success: false,
      error: "Upload the file to create this item",
      fieldErrors: { type: ["Upload the file to create this item"] },
    });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("passes parsed data with the session user id and returns the created item", async () => {
    const item = { id: "item-9", title: "Hook" } as Item;
    auth.mockResolvedValue({ user: { id: "user-1" } });
    createItemQuery.mockResolvedValue(item);

    await expect(createItem(validCreate)).resolves.toEqual({ success: true, data: item });
    expect(createItemQuery).toHaveBeenCalledWith("user-1", {
      type: "snippet",
      title: "Hook",
      content: "x",
      tags: ["a"],
    });
  });

  it("returns 'Item type not found' when the query returns null", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    createItemQuery.mockResolvedValue(null);

    await expect(createItem(validCreate)).resolves.toEqual({ success: false, error: "Item type not found" });
  });

  it("returns a friendly error when the db throws", async () => {
    auth.mockResolvedValue({ user: { id: "user-1" } });
    createItemQuery.mockRejectedValue(new Error("db down"));

    await expect(createItem(validCreate)).resolves.toEqual({
      success: false,
      error: "Could not create the item. Please try again.",
    });
  });
});
