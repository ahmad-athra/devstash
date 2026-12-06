import { prisma } from '../prisma';
import { Collection } from '@/types/dashboard';
import { mapItemType } from '../utils';


// Fetch all collections for the specified user (or default demo user) from the database
export async function getCollections(userId?: string): Promise<Collection[]> {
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

  // Load all item types to map defaultTypeId cuids to names
  const itemTypes = await prisma.itemType.findMany();
  const typeMap = new Map(itemTypes.map(t => [t.id, t]));

  const dbCollections = await prisma.collection.findMany({
    where: {
      userId: targetUserId,
    },
    include: {
      // Only what collection cards need per item: its id and type (colors, icons, counts)
      items: {
        select: {
          item: {
            select: { id: true, itemType: true },
          },
        },
      },
    },
    orderBy: {
      updatedAt: 'desc',
    },
  });

  return dbCollections.map((col) => {
    const items = col.items.map((ci) => ({
      id: ci.item.id,
      itemType: mapItemType(ci.item.itemType),
    }));

    // Resolve defaultTypeId cuid to 'type-name' format
    const defaultType = col.defaultTypeId ? typeMap.get(col.defaultTypeId) : null;
    const defaultTypeId = defaultType ? `type-${defaultType.name.toLowerCase()}` : undefined;

    return {
      id: col.id,
      name: col.name,
      description: col.description || undefined,
      isFavorite: col.isFavorite,
      defaultTypeId,
      defaultTypeColor: defaultType?.color,
      itemCount: items.length,
      items,
      createdAt: col.createdAt.toISOString(),
      updatedAt: col.updatedAt.toISOString(),
    };
  });
}
