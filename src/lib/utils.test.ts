import { describe, expect, it } from "vitest";
import {
  cn,
  getCollectionThemeColor,
  mapContentType,
  mapItem,
  mapItemType,
  mapProOnly,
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
