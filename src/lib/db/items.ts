import { prisma } from '../prisma';
import { Item, ItemSummary } from '@/types/dashboard';
import { mapItem, mapItemSummary } from '../utils';
import { getEditableFields, type CreateItemData, type UpdateItemData } from '../item-schema';
import { isUploadKind } from '../file-upload';

// Fields a card needs. `content` is only read to build the preview on the server;
// the full text never reaches the browser from list queries.
const ITEM_SUMMARY_SELECT = {
  id: true,
  title: true,
  description: true,
  contentType: true,
  content: true,
  url: true,
  // Only read to tell whether an uploaded file exists (see hasFile); the key isn't sent
  fileUrl: true,
  fileName: true,
  fileSize: true,
  language: true,
  isFavorite: true,
  isPinned: true,
  createdAt: true,
  updatedAt: true,
  itemType: true,
  tags: { select: { tag: { select: { id: true, name: true } } } },
} as const;

// Fetch card data for all items of the specified user (or default demo user)
export async function getItems(userId?: string): Promise<ItemSummary[]> {
  let targetUserId = userId;

  if (!targetUserId) {
    // Find the seeded demo user
    let user = await prisma.user.findUnique({
      where: { email: 'demo@devstash.io' },
    });

    if (!user) {
      // Fallback to first user in the database if demo user doesn't exist
      user = await prisma.user.findFirst();
    }
    
    targetUserId = user?.id;
  }

  if (!targetUserId) {
    return [];
  }

  const dbItems = await prisma.item.findMany({
    where: {
      userId: targetUserId,
    },
    select: ITEM_SUMMARY_SELECT,
    // Most recently updated first, matching the client-side list order
    orderBy: {
      updatedAt: 'desc',
    },
  });

  return dbItems.map(mapItemSummary);
}

const ITEM_DETAIL_INCLUDE = {
  itemType: true,
  tags: { include: { tag: true } },
  collections: { include: { collection: true } },
} as const;

// Fetch one item with its full detail, scoped to its owner.
// Returns null when the item doesn't exist or belongs to another user.
export async function getItemById(id: string, userId: string): Promise<Item | null> {
  const dbItem = await prisma.item.findFirst({
    where: { id, userId },
    include: ITEM_DETAIL_INCLUDE,
  });

  return dbItem ? mapItem(dbItem) : null;
}

export interface DeletedItem {
  id: string;
  /** Storage key of the item's uploaded file, so the caller can remove it from storage */
  fileKey: string | null;
}

// Permanently delete an item, scoped to its owner. Tag and collection links go with it
// (cascade). Returns null when the item doesn't exist or belongs to another user.
export async function deleteItem(id: string, userId: string): Promise<DeletedItem | null> {
  return prisma.$transaction(async (tx) => {
    const owned = await tx.item.findFirst({
      where: { id, userId },
      select: { id: true, contentType: true, fileUrl: true },
    });
    if (!owned) return null;

    const { count } = await tx.item.deleteMany({ where: { id, userId } });
    if (count === 0) return null;

    return { id, fileKey: owned.contentType === 'FILE' ? owned.fileUrl : null };
  });
}

export interface ItemFile {
  key: string;
  fileName: string;
  fileSize: number | null;
  typeName: string;
}

// The uploaded file of a file / image item, scoped to its owner.
// Returns null when the item doesn't exist, belongs to another user or has no file.
export async function getItemFile(id: string, userId: string): Promise<ItemFile | null> {
  const dbItem = await prisma.item.findFirst({
    where: { id, userId, contentType: 'FILE' },
    select: { fileUrl: true, fileName: true, fileSize: true, itemType: { select: { name: true } } },
  });
  if (!dbItem?.fileUrl) return null;

  return {
    key: dbItem.fileUrl,
    fileName: dbItem.fileName || 'file',
    fileSize: dbItem.fileSize,
    typeName: dbItem.itemType.name,
  };
}


// Update an item's editable fields and replace its tags, scoped to its owner.
// Optional fields left undefined are not touched. Returns the updated detail,
// or null when the item doesn't exist or belongs to another user.
export async function updateItem(id: string, userId: string, data: UpdateItemData): Promise<Item | null> {
  return prisma.$transaction(async (tx) => {
    const owned = await tx.item.findFirst({ where: { id, userId }, select: { id: true } });
    if (!owned) return null;

    const dbItem = await tx.item.update({
      where: { id },
      data: {
        title: data.title,
        description: data.description,
        content: data.content,
        language: data.language,
        fileName: data.fileName,
        url: data.url,
        tags: {
          deleteMany: {},
          create: data.tags.map((name) => ({
            tag: { connectOrCreate: { where: { name }, create: { name } } },
          })),
        },
      },
      include: ITEM_DETAIL_INCLUDE,
    });

    return mapItem(dbItem);
  });
}

// A stored upload for a new file / image item
export interface StoredUpload {
  key: string;
  fileName: string;
  fileSize: number;
}

// Create an item of a system type for its owner, with its tags.
// Fields that don't apply to the type are not stored. A file / image item stores its
// upload's key (in fileUrl), name and size. Returns the new item's detail, or null when
// the system type doesn't exist.
export async function createItem(userId: string, data: CreateItemData, upload?: StoredUpload): Promise<Item | null> {
  const itemType = await prisma.itemType.findFirst({
    where: { name: data.type, isSystem: true },
    select: { id: true },
  });
  if (!itemType) return null;

  const fields = getEditableFields(data.type);
  const file = isUploadKind(data.type) ? upload : undefined;
  const dbItem = await prisma.item.create({
    data: {
      title: data.title,
      description: data.description ?? null,
      contentType: file ? 'FILE' : fields.url ? 'URL' : 'TEXT',
      content: fields.content ? data.content ?? null : null,
      language: fields.language ? data.language ?? null : null,
      fileName: file ? file.fileName : fields.fileName ? data.fileName ?? null : null,
      fileUrl: file ? file.key : null,
      fileSize: file ? file.fileSize : null,
      url: fields.url ? data.url ?? null : null,
      userId,
      itemTypeId: itemType.id,
      tags: {
        create: data.tags.map((name) => ({
          tag: { connectOrCreate: { where: { name }, create: { name } } },
        })),
      },
    },
    include: ITEM_DETAIL_INCLUDE,
  });

  return mapItem(dbItem);
}
