import { describe, it, expect, vi, beforeEach } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), findFirst: vi.fn() },
  itemType: { findMany: vi.fn() },
  collection: { findMany: vi.fn() },
}));

vi.mock('../prisma', () => ({ prisma: prismaMock }));

import { getCollections } from './collections';

const snippetType = {
  id: 'type-cuid-snippet',
  name: 'snippet',
  icon: 'Code',
  color: '#3b82f6',
  isSystem: true,
  userId: null,
};
const promptType = {
  id: 'type-cuid-prompt',
  name: 'Prompt',
  icon: 'Sparkles',
  color: '#8b5cf6',
  isSystem: true,
  userId: null,
};

function buildCollection(overrides: Record<string, unknown> = {}) {
  return {
    id: 'col-1',
    name: 'React Patterns',
    description: 'Hooks and more' as string | null,
    isFavorite: true,
    defaultTypeId: null as string | null,
    userId: 'user-1',
    items: [
      { item: { id: 'item-1', itemType: snippetType } },
      { item: { id: 'item-2', itemType: promptType } },
    ],
    createdAt: new Date('2026-11-01T10:00:00.000Z'),
    updatedAt: new Date('2026-11-02T10:00:00.000Z'),
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  prismaMock.itemType.findMany.mockResolvedValue([snippetType, promptType]);
});

describe('getCollections', () => {
  it('maps items to id + itemType refs only and counts them', async () => {
    prismaMock.collection.findMany.mockResolvedValue([buildCollection()]);

    const [col] = await getCollections('user-1');

    expect(col.itemCount).toBe(2);
    expect(col.items).toEqual([
      {
        id: 'item-1',
        itemType: {
          id: 'type-snippet',
          name: 'snippet',
          icon: 'Code',
          color: '#3b82f6',
          contentType: 'TEXT',
          proOnly: false,
        },
      },
      expect.objectContaining({ id: 'item-2', itemType: expect.objectContaining({ id: 'type-prompt' }) }),
    ]);
    expect(Object.keys(col.items[0]).sort()).toEqual(['id', 'itemType']);
  });

  it('only selects id and itemType for each collection item', async () => {
    prismaMock.collection.findMany.mockResolvedValue([]);

    await getCollections('user-1');

    const args = prismaMock.collection.findMany.mock.calls[0][0];
    expect(args.where).toEqual({ userId: 'user-1' });
    expect(args.orderBy).toEqual({ updatedAt: 'desc' });
    expect(args.include.items).toEqual({
      select: { item: { select: { id: true, itemType: true } } },
    });
  });

  it('maps scalar fields and serializes dates', async () => {
    prismaMock.collection.findMany.mockResolvedValue([buildCollection({ description: null })]);

    const [col] = await getCollections('user-1');

    expect(col).toMatchObject({
      id: 'col-1',
      name: 'React Patterns',
      description: undefined,
      isFavorite: true,
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-02T10:00:00.000Z',
    });
  });

  it('resolves defaultTypeId cuid to type-<lowercase name>', async () => {
    prismaMock.collection.findMany.mockResolvedValue([
      buildCollection({ defaultTypeId: 'type-cuid-prompt', items: [] }),
    ]);

    const [col] = await getCollections('user-1');

    expect(col.defaultTypeId).toBe('type-prompt');
    expect(col.defaultTypeColor).toBe('#8b5cf6');
    expect(col.itemCount).toBe(0);
    expect(col.items).toEqual([]);
  });

  it('leaves defaultTypeId undefined when unset or unknown', async () => {
    prismaMock.collection.findMany.mockResolvedValue([
      buildCollection({ id: 'a', defaultTypeId: null }),
      buildCollection({ id: 'b', defaultTypeId: 'missing-cuid' }),
    ]);

    const cols = await getCollections('user-1');

    expect(cols[0].defaultTypeId).toBeUndefined();
    expect(cols[1].defaultTypeId).toBeUndefined();
    expect(cols[0].defaultTypeColor).toBeUndefined();
    expect(cols[1].defaultTypeColor).toBeUndefined();
  });

  it('uses the given userId without looking up users', async () => {
    prismaMock.collection.findMany.mockResolvedValue([]);

    await getCollections('user-9');

    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.user.findFirst).not.toHaveBeenCalled();
    expect(prismaMock.collection.findMany.mock.calls[0][0].where).toEqual({ userId: 'user-9' });
  });

  it('falls back to the demo user when no userId is given', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'demo-id' });
    prismaMock.collection.findMany.mockResolvedValue([]);

    await getCollections();

    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'demo@devstash.io' },
    });
    expect(prismaMock.user.findFirst).not.toHaveBeenCalled();
    expect(prismaMock.collection.findMany.mock.calls[0][0].where).toEqual({ userId: 'demo-id' });
  });

  it('falls back to the first user when the demo user is missing', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.findFirst.mockResolvedValue({ id: 'first-id' });
    prismaMock.collection.findMany.mockResolvedValue([]);

    await getCollections();

    expect(prismaMock.collection.findMany.mock.calls[0][0].where).toEqual({ userId: 'first-id' });
  });

  it('returns an empty array when no user exists', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.findFirst.mockResolvedValue(null);

    await expect(getCollections()).resolves.toEqual([]);
    expect(prismaMock.collection.findMany).not.toHaveBeenCalled();
  });

  it('propagates Prisma errors', async () => {
    prismaMock.collection.findMany.mockRejectedValue(new Error('db down'));

    await expect(getCollections('user-1')).rejects.toThrow('db down');
  });
});
