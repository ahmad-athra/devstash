import { prisma } from '../prisma';
import { Item, ItemSummary } from '@/types/dashboard';
import { mapItem, mapItemSummary } from '../utils';
import { getEditableFields, type CreateItemData, type UpdateItemData } from '../item-schema';

// Fields a card needs. `content` is only read to build the preview on the server;
// the full text never reaches the browser from list queries.
const ITEM_SUMMARY_SELECT = {
  id: true,
  title: true,
  description: true,
  contentType: true,
  content: true,
  url: true,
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

// Permanently delete an item, scoped to its owner. Tag and collection links go with it
// (cascade). Returns false when the item doesn't exist or belongs to another user.
export async function deleteItem(id: string, userId: string): Promise<boolean> {
  const { count } = await prisma.item.deleteMany({ where: { id, userId } });
  return count > 0;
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

// Create an item of a system type for its owner, with its tags.
// Fields that don't apply to the type are not stored. Returns the new item's detail,
// or null when the system type doesn't exist.
export async function createItem(userId: string, data: CreateItemData): Promise<Item | null> {
  const itemType = await prisma.itemType.findFirst({
    where: { name: data.type, isSystem: true },
    select: { id: true },
  });
  if (!itemType) return null;

  const fields = getEditableFields(data.type);
  const dbItem = await prisma.item.create({
    data: {
      title: data.title,
      description: data.description ?? null,
      contentType: fields.url ? 'URL' : 'TEXT',
      content: fields.content ? data.content ?? null : null,
      language: fields.language ? data.language ?? null : null,
      fileName: fields.fileName ? data.fileName ?? null : null,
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
