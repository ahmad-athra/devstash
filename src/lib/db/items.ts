import { prisma } from '../prisma';
import { Item, ItemSummary } from '@/types/dashboard';
import { mapItem, mapItemSummary } from '../utils';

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
    orderBy: {
      createdAt: 'desc',
    },
  });

  return dbItems.map(mapItemSummary);
}

// Fetch one item with its full detail, scoped to its owner.
// Returns null when the item doesn't exist or belongs to another user.
export async function getItemById(id: string, userId: string): Promise<Item | null> {
  const dbItem = await prisma.item.findFirst({
    where: { id, userId },
    include: {
      itemType: true,
      tags: { include: { tag: true } },
      collections: { include: { collection: true } },
    },
  });

  return dbItem ? mapItem(dbItem) : null;
}
