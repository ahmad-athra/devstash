import { describe, expect, it } from "vitest";
import {
  cn,
  getCollectionThemeColor,
  mapContentType,
  mapItem,
  mapItemSummary,
  mapItemType,
  mapProOnly,
  toItemSummary,
} from "@/lib/utils";
import { MOCK_ITEM_TYPES } from "@/lib/mockData";
import type { Collection, Item } from "@/types/dashboard";

const dbSnippetType = {
  id: "cuid-snippet",
  name: "snippet",
  icon: "Code",
  color: "#3b82f6",
  isSystem: true,
  userId: null,
};

function makeItem(typeKey: string): Item {
  return {
    id: `item-${typeKey}`,
    title: typeKey,
    contentType: "TEXT",
    isFavorite: false,
    isPinned: false,
    itemType: MOCK_ITEM_TYPES[typeKey],
    tags: [],
    collections: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function makeCollection(overrides: Partial<Collection> = {}): Collection {
  return {
    id: "col-1",
    name: "Test",
    isFavorite: false,
    itemCount: 0,
    items: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("cn", () => {
  it("joins classes and resolves Tailwind conflicts", () => {
    expect(cn("p-2", false && "hidden", "p-4")).toBe("p-4");
  });
});

describe("mapContentType", () => {
  it.each([
    ["link", "URL"],
    ["LINK", "URL"],
    ["file", "FILE"],
    ["image", "FILE"],
    ["snippet", "TEXT"],
    ["custom", "TEXT"],
  ])("maps %s to %s", (name, expected) => {
    expect(mapContentType(name)).toBe(expected);
  });
});

describe("mapProOnly", () => {
  it("flags file and image types as Pro", () => {
    expect(mapProOnly("File")).toBe(true);
    expect(mapProOnly("image")).toBe(true);
    expect(mapProOnly("snippet")).toBe(false);
  });
});

describe("mapItemType", () => {
  it("maps a DB item type to the UI shape", () => {
    expect(mapItemType(dbSnippetType)).toEqual({
      id: "type-snippet",
      name: "snippet",
      icon: "Code",
      color: "#3b82f6",
      contentType: "TEXT",
      proOnly: false,
    });
  });
});

describe("mapItem", () => {
  const createdAt = new Date("2026-02-01T10:00:00.000Z");
  const updatedAt = new Date("2026-02-02T10:00:00.000Z");

  it("maps nulls to undefined, flattens relations and serializes dates", () => {
    const item = mapItem({
      id: "item-1",
      title: "useDebounce",
      description: null,
      contentType: "TEXT",
      content: "const x = 1;",
      url: null,
      fileUrl: null,
      fileName: null,
      fileSize: null,
      language: "typescript",
      isFavorite: true,
      isPinned: false,
      itemType: dbSnippetType,
      tags: [{ tag: { id: "tag-1", name: "react" } }],
      collections: [{ collection: { id: "col-1", name: "React Hooks" } }],
      createdAt,
      updatedAt,
    });

    expect(item).toMatchObject({
      id: "item-1",
      description: undefined,
      url: undefined,
      fileSize: undefined,
      language: "typescript",
      isFavorite: true,
      itemType: { id: "type-snippet" },
      tags: [{ id: "tag-1", name: "react" }],
      collections: [{ id: "col-1", name: "React Hooks" }],
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    });
  });
});

describe("mapItemSummary", () => {
  const createdAt = new Date("2026-02-01T10:00:00.000Z");
  const updatedAt = new Date("2026-02-02T10:00:00.000Z");

  function buildRow(overrides: Record<string, unknown> = {}) {
    return {
      id: "item-1",
      title: "useDebounce",
      description: "A hook" as string | null,
      contentType: "TEXT",
      content: "const x = 1;" as string | null,
      url: null as string | null,
      fileUrl: null as string | null,
      fileName: null as string | null,
      fileSize: null as number | null,
      language: "typescript" as string | null,
      isFavorite: true,
      isPinned: false,
      itemType: dbSnippetType,
      tags: [{ tag: { id: "tag-1", name: "react" } }],
      createdAt,
      updatedAt,
      ...overrides,
    };
  }

  it("maps fields, flattens tags and serializes dates", () => {
    const summary = mapItemSummary(buildRow());

    expect(summary).toEqual({
      id: "item-1",
      title: "useDebounce",
      description: "A hook",
      contentType: "TEXT",
      contentPreview: "const x = 1;",
      url: undefined,
      fileName: undefined,
      fileSize: undefined,
      hasFile: false,
      language: "typescript",
      isFavorite: true,
      isPinned: false,
      itemType: mapItemType(dbSnippetType),
      tags: [{ id: "tag-1", name: "react" }],
      createdAt: "2026-02-01T10:00:00.000Z",
      updatedAt: "2026-02-02T10:00:00.000Z",
    });
  });

  it("maps null optional fields to undefined", () => {
    const summary = mapItemSummary(
      buildRow({ description: null, language: null, content: null }),
    );

    expect(summary.description).toBeUndefined();
    expect(summary.language).toBeUndefined();
    expect(summary.contentPreview).toBeUndefined();
  });

  it("never exposes full content, fileUrl or collections", () => {
    const summary = mapItemSummary(
      buildRow({ fileUrl: "https://r2/file", collections: [{ collection: { id: "c", name: "n" } }] }),
    ) as unknown as Record<string, unknown>;

    expect(summary).not.toHaveProperty("content");
    expect(summary).not.toHaveProperty("fileUrl");
    expect(summary).not.toHaveProperty("collections");
  });

  it("sets hasFile for a storage key but not for placeholders or null", () => {
    const key = mapItemSummary(buildRow({ fileUrl: "users/u1/image/a.png" }));
    const placeholder = mapItemSummary(buildRow({ fileUrl: "#mock-url-png" }));
    const traversal = mapItemSummary(buildRow({ fileUrl: "users/../secret" }));

    expect(key.hasFile).toBe(true);
    expect(key).not.toHaveProperty("fileUrl");
    expect(placeholder.hasFile).toBe(false);
    expect(traversal.hasFile).toBe(false);
    expect(mapItemSummary(buildRow()).hasFile).toBe(false);
  });

  it("truncates long TEXT content to 200 chars plus an ellipsis", () => {
    const summary = mapItemSummary(buildRow({ content: "a".repeat(500) }));

    expect(summary.contentPreview).toBe(`${"a".repeat(200)}…`);
  });

  it("keeps content of exactly 200 chars untouched", () => {
    const content = "b".repeat(200);

    expect(mapItemSummary(buildRow({ content })).contentPreview).toBe(content);
  });

  it("builds no preview for non-TEXT items but keeps url and file info", () => {
    const link = mapItemSummary(
      buildRow({ contentType: "URL", content: "ignored", url: "https://example.com" }),
    );
    const file = mapItemSummary(
      buildRow({ contentType: "FILE", content: "ignored", fileName: "a.pdf", fileSize: 42 }),
    );

    expect(link.contentPreview).toBeUndefined();
    expect(link.url).toBe("https://example.com");
    expect(file.contentPreview).toBeUndefined();
    expect(file.fileName).toBe("a.pdf");
    expect(file.fileSize).toBe(42);
  });
});

describe("toItemSummary", () => {
  function buildItem(overrides: Partial<Item> = {}): Item {
    return {
      ...makeItem("snippet"),
      content: "full content",
      fileUrl: "https://r2/file",
      collections: [{ id: "col-1", name: "Hooks" }],
      ...overrides,
    };
  }

  it("copies card fields and drops content, fileUrl and collections", () => {
    const summary = toItemSummary(buildItem()) as unknown as Record<string, unknown>;

    expect(summary).toMatchObject({
      id: "item-snippet",
      contentType: "TEXT",
      contentPreview: "full content",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(summary).not.toHaveProperty("content");
    expect(summary).not.toHaveProperty("fileUrl");
    expect(summary).not.toHaveProperty("collections");
  });

  it("sets hasFile only for a storage-key fileUrl and never exposes the key", () => {
    const withKey = toItemSummary(buildItem({ fileUrl: "users/u1/file/a.pdf" }));
    const placeholder = toItemSummary(buildItem({ fileUrl: "#mock-url-png" }));
    const none = toItemSummary(buildItem({ fileUrl: undefined }));

    expect(withKey.hasFile).toBe(true);
    expect(withKey).not.toHaveProperty("fileUrl");
    expect(placeholder.hasFile).toBe(false);
    expect(none.hasFile).toBe(false);
  });

  it("truncates long TEXT content", () => {
    const summary = toItemSummary(buildItem({ content: "x".repeat(300) }));

    expect(summary.contentPreview).toBe(`${"x".repeat(200)}…`);
  });

  it("has no preview for URL items or empty content", () => {
    expect(
      toItemSummary(buildItem({ contentType: "URL", url: "https://e.com" })).contentPreview,
    ).toBeUndefined();
    expect(toItemSummary(buildItem({ content: undefined })).contentPreview).toBeUndefined();
  });
});

describe("getCollectionThemeColor", () => {
  it("uses the color of the dominant item type", () => {
    const col = makeCollection({
      items: [makeItem("prompt"), makeItem("snippet"), makeItem("prompt")],
    });
    expect(getCollectionThemeColor(col)).toBe(MOCK_ITEM_TYPES.prompt.color);
  });

  it("falls back to the default type for empty collections", () => {
    const col = makeCollection({ defaultTypeId: "type-command" });
    expect(getCollectionThemeColor(col)).toBe(MOCK_ITEM_TYPES.command.color);
  });

  it("falls back to the note color when no default type is set", () => {
    expect(getCollectionThemeColor(makeCollection())).toBe(
      MOCK_ITEM_TYPES.note.color,
    );
  });

  it("falls back to the note color for an unknown default type", () => {
    const col = makeCollection({ defaultTypeId: "type-unknown" });
    expect(getCollectionThemeColor(col)).toBe(MOCK_ITEM_TYPES.note.color);
  });
});
