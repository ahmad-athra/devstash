import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth, updateItemQuery } = vi.hoisted(() => ({
  auth: vi.fn(),
  updateItemQuery: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/db/items", () => ({ updateItem: updateItemQuery }));

import { updateItem } from "@/actions/items";
import type { Item } from "@/types/dashboard";

const validData = { title: "  New title ", tags: [" a ", "a", "b"] };

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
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
