export type ContentType = 'TEXT' | 'URL' | 'FILE';

export interface ItemType {
  id: string;
  name: string;
  icon: string;
  color: string;
  contentType: ContentType;
  proOnly: boolean;
}

export interface Tag {
  id: string;
  name: string;
}

// Card / list data. Lists never carry full content; the drawer fetches `Item` on demand.
export interface ItemSummary {
  id: string;
  title: string;
  description?: string;
  contentType: ContentType;
  /** Start of the TEXT content (see createContentPreview), for the card preview */
  contentPreview?: string;
  url?: string;
  fileName?: string;
  fileSize?: number;
  /** Whether a file / image item has an uploaded file in storage (seeded placeholders don't) */
  hasFile?: boolean;
  language?: string;
  isFavorite: boolean;
  isPinned: boolean;
  itemType: ItemType;
  tags: Tag[];
  createdAt: string;
  updatedAt: string;
}

// Full item detail, from GET /api/items/[id] (or a client-only item being created / edited)
export interface Item extends Omit<ItemSummary, 'contentPreview' | 'hasFile'> {
  content?: string;
  fileUrl?: string;
  collections: { id: string; name: string }[];
}

// What a collection needs to know about each of its items (colors, type icons, counts)
export interface CollectionItemRef {
  id: string;
  itemType: ItemType;
}

export interface Collection {
  id: string;
  name: string;
  description?: string;
  isFavorite: boolean;
  defaultTypeId?: string;
  /** Color of the default type, from item_types; colors an empty collection */
  defaultTypeColor?: string;
  itemCount: number;
  items: CollectionItemRef[];
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  image?: string;
  isPro: boolean;
  createdAt: string;
  updatedAt: string;
}

