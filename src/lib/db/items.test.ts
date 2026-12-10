import { describe, it, expect, vi, beforeEach } from 'vitest';

const prismaMock = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), findFirst: vi.fn() },
  item: { findMany: vi.fn(), findFirst: vi.fn(), update: vi.fn(), deleteMany: vi.fn(), create: vi.fn(), count: vi.fn() },
  itemType: { findFirst: vi.fn() },
  $transaction: vi.fn(),
}));

vi.mock('../prisma', () => ({ prisma: prismaMock }));

import { getItems, getItemById, updateItem, deleteItem, createItem, getItemFile } from './items';

function buildDbItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'item-1',
    title: 'useDebounce hook',
    description: 'A debounce hook',
    contentType: 'TEXT',
    content: 'export const x = 1;',
    url: null,
    fileUrl: null,
    fileName: null,
    fileSize: null,
    language: 'typescript',
    isFavorite: true,
    isPinned: false,
    userId: 'user-1',
    itemTypeId: 'type-1',
    itemType: {
      id: 'type-1',
      name: 'snippet',
      icon: 'Code',
      color: '#3b82f6',
      isSystem: true,
      userId: null,
    },
    tags: [{ itemId: 'item-1', tagId: 'tag-1', tag: { id: 'tag-1', name: 'react' } }],
    collections: [
      {
        itemId: 'item-1',
        collectionId: 'col-1',
        collection: { id: 'col-1', name: 'React Patterns' },
      },
    ],
    createdAt: new Date('2026-11-01T10:00:00.000Z'),
    updatedAt: new Date('2026-11-02T10:00:00.000Z'),
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  prismaMock.$transaction.mockImplementation(async (fn: (tx: typeof prismaMock) => unknown) =>
    fn(prismaMock),
  );
});

describe('updateItem', () => {
  const data = {
    title: 'New',
    description: null,
    content: 'body',
    language: undefined,
    url: undefined,
    tags: ['react', 'hooks'],
  };

  it('returns null and does not update when the item is not owned', async () => {
    prismaMock.item.findFirst.mockResolvedValue(null);

    await expect(updateItem('item-1', 'other', data)).resolves.toBeNull();

    expect(prismaMock.item.findFirst).toHaveBeenCalledWith({
      where: { id: 'item-1', userId: 'other' },
      select: { id: true },
    });
    expect(prismaMock.item.update).not.toHaveBeenCalled();
  });

  it('updates fields, replaces tags by name and returns the mapped item', async () => {
    prismaMock.item.findFirst.mockResolvedValue({ id: 'item-1' });
    prismaMock.item.update.mockResolvedValue(buildDbItem({ title: 'New' }));

    const item = await updateItem('item-1', 'user-1', data);

    const args = prismaMock.item.update.mock.calls[0][0];
    expect(args.where).toEqual({ id: 'item-1' });
    expect(args.data).toMatchObject({
      title: 'New',
      description: null,
      content: 'body',
      language: undefined,
      url: undefined,
    });
    expect(args.data.tags).toEqual({
      deleteMany: {},
      create: [
        { tag: { connectOrCreate: { where: { name: 'react' }, create: { name: 'react' } } } },
        { tag: { connectOrCreate: { where: { name: 'hooks' }, create: { name: 'hooks' } } } },
      ],
    });
    expect(args.include).toMatchObject({ itemType: true });
    expect(item).toMatchObject({ id: 'item-1', tags: [{ id: 'tag-1', name: 'react' }] });
  });

  it('sets, clears or leaves the file name as given', async () => {
    prismaMock.item.findFirst.mockResolvedValue({ id: 'item-1' });
    prismaMock.item.update.mockResolvedValue(buildDbItem());

    await updateItem('item-1', 'user-1', { ...data, fileName: 'hook.ts' });
    await updateItem('item-1', 'user-1', { ...data, fileName: null });
    await updateItem('item-1', 'user-1', data);

    const [set, cleared, untouched] = prismaMock.item.update.mock.calls.map((call) => call[0].data);
    expect(set.fileName).toBe('hook.ts');
    expect(cleared.fileName).toBeNull();
    expect(untouched.fileName).toBeUndefined();
  });

  it('clears all tags when given an empty array', async () => {
    prismaMock.item.findFirst.mockResolvedValue({ id: 'item-1' });
    prismaMock.item.update.mockResolvedValue(buildDbItem({ tags: [] }));

    await updateItem('item-1', 'user-1', { ...data, tags: [] });

    expect(prismaMock.item.update.mock.calls[0][0].data.tags).toEqual({ deleteMany: {}, create: [] });
  });

  it('propagates database errors', async () => {
    prismaMock.item.findFirst.mockResolvedValue({ id: 'item-1' });
    prismaMock.item.update.mockRejectedValue(new Error('db down'));

    await expect(updateItem('item-1', 'user-1', data)).rejects.toThrow('db down');
  });
});

describe('getItemById', () => {
  it('scopes the query by both id and userId', async () => {
    prismaMock.item.findFirst.mockResolvedValue(null);

    await getItemById('item-1', 'user-1');

    expect(prismaMock.item.findFirst).toHaveBeenCalledTimes(1);
    const args = prismaMock.item.findFirst.mock.calls[0][0];
    expect(args.where).toEqual({ id: 'item-1', userId: 'user-1' });
    expect(args.include).toMatchObject({
      itemType: true,
      tags: { include: { tag: true } },
      collections: { include: { collection: true } },
    });
  });

  it('returns the mapped item', async () => {
    prismaMock.item.findFirst.mockResolvedValue(buildDbItem());

    const item = await getItemById('item-1', 'user-1');

    expect(item).toMatchObject({
      id: 'item-1',
      title: 'useDebounce hook',
      contentType: 'TEXT',
      language: 'typescript',
      isFavorite: true,
      isPinned: false,
      tags: [{ id: 'tag-1', name: 'react' }],
      collections: [{ id: 'col-1', name: 'React Patterns' }],
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-02T10:00:00.000Z',
    });
    expect(item?.itemType.name).toBe('snippet');
  });

  it('maps null optional fields to undefined', async () => {
    prismaMock.item.findFirst.mockResolvedValue(
      buildDbItem({ description: null, content: null, language: null, tags: [], collections: [] }),
    );

    const item = await getItemById('item-1', 'user-1');

    expect(item?.description).toBeUndefined();
    expect(item?.content).toBeUndefined();
    expect(item?.language).toBeUndefined();
    expect(item?.tags).toEqual([]);
    expect(item?.collections).toEqual([]);
  });

  it('returns null when the item is not found or belongs to another user', async () => {
    prismaMock.item.findFirst.mockResolvedValue(null);

    await expect(getItemById('item-1', 'other-user')).resolves.toBeNull();
  });

  it('propagates Prisma errors', async () => {
    prismaMock.item.findFirst.mockRejectedValue(new Error('db down'));

    await expect(getItemById('item-1', 'user-1')).rejects.toThrow('db down');
  });
});

describe('getItems', () => {
  it('uses the given userId without looking up users', async () => {
    prismaMock.item.findMany.mockResolvedValue([buildDbItem()]);

    const items = await getItems('user-9');

    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.user.findFirst).not.toHaveBeenCalled();
    expect(prismaMock.item.findMany.mock.calls[0][0].where).toEqual({ userId: 'user-9' });
    expect(prismaMock.item.findMany.mock.calls[0][0].orderBy).toEqual({ updatedAt: 'desc' });
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe('item-1');
  });

  it('always scopes the query to the given userId and never looks up another user', async () => {
    prismaMock.item.findMany.mockResolvedValue([]);

    await getItems('user-a');
    await getItems('user-b');

    expect(prismaMock.item.findMany.mock.calls.map((call) => call[0].where)).toEqual([
      { userId: 'user-a' },
      { userId: 'user-b' },
    ]);
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.user.findFirst).not.toHaveBeenCalled();
  });

  it('queries with select (no include) and does not select collections', async () => {
    prismaMock.item.findMany.mockResolvedValue([]);

    await getItems('user-1');

    const args = prismaMock.item.findMany.mock.calls[0][0];
    expect(args.include).toBeUndefined();
    expect(args.select).toBeDefined();
    expect(args.select).not.toHaveProperty('collections');
    expect(args.select).toMatchObject({
      id: true,
      title: true,
      fileUrl: true,
      content: true,
      itemType: true,
      tags: { select: { tag: { select: { id: true, name: true } } } },
    });
  });

  it('returns summaries with a preview and no content, fileUrl or collections', async () => {
    prismaMock.item.findMany.mockResolvedValue([buildDbItem({ fileUrl: 'https://r2/x' })]);

    const [item] = await getItems('user-1');

    expect(item.contentPreview).toBe('export const x = 1;');
    expect(item.tags).toEqual([{ id: 'tag-1', name: 'react' }]);
    expect(item.createdAt).toBe('2026-11-01T10:00:00.000Z');
    expect(item).not.toHaveProperty('content');
    expect(item).not.toHaveProperty('fileUrl');
    expect(item).not.toHaveProperty('collections');
    expect(item.hasFile).toBe(false);
  });

  it('flags items whose fileUrl is an uploaded storage key, without sending the key', async () => {
    prismaMock.item.findMany.mockResolvedValue([buildDbItem({ contentType: 'FILE', fileUrl: 'users/u1/image/a-photo.png' })]);

    const [item] = await getItems('user-1');

    expect(item.hasFile).toBe(true);
    expect(item).not.toHaveProperty('fileUrl');
  });

  it('truncates long TEXT content to 200 chars plus an ellipsis', async () => {
    prismaMock.item.findMany.mockResolvedValue([buildDbItem({ content: 'z'.repeat(1000) })]);

    const [item] = await getItems('user-1');

    expect(item.contentPreview).toBe(`${'z'.repeat(200)}…`);
  });

  it('keeps url for URL items and gives them no preview', async () => {
    prismaMock.item.findMany.mockResolvedValue([
      buildDbItem({
        contentType: 'URL',
        content: null,
        url: 'https://example.com',
        itemType: { id: 'type-5', name: 'link', icon: 'Link', color: '#10b981', isSystem: true, userId: null },
      }),
    ]);

    const [item] = await getItems('user-1');

    expect(item.url).toBe('https://example.com');
    expect(item.contentPreview).toBeUndefined();
    expect(item.itemType.name).toBe('link');
  });
});

describe('deleteItem', () => {
  it('deletes only the item owned by the user and returns its id', async () => {
    prismaMock.item.findFirst.mockResolvedValue({ id: 'item-1', contentType: 'TEXT', fileUrl: null });
    prismaMock.item.deleteMany.mockResolvedValue({ count: 1 });

    await expect(deleteItem('item-1', 'user-1')).resolves.toEqual({ id: 'item-1', fileKey: null });
    expect(prismaMock.item.findFirst).toHaveBeenCalledWith({
      where: { id: 'item-1', userId: 'user-1' },
      select: { id: true, contentType: true, fileUrl: true },
    });
    expect(prismaMock.item.deleteMany).toHaveBeenCalledWith({ where: { id: 'item-1', userId: 'user-1' } });
  });

  it('returns the storage key of a file item', async () => {
    prismaMock.item.findFirst.mockResolvedValue({ id: 'item-1', contentType: 'FILE', fileUrl: 'users/u/file/1-a.pdf' });
    prismaMock.item.deleteMany.mockResolvedValue({ count: 1 });

    await expect(deleteItem('item-1', 'user-1')).resolves.toEqual({ id: 'item-1', fileKey: 'users/u/file/1-a.pdf' });
  });

  it('ignores fileUrl for items that are not FILE content', async () => {
    prismaMock.item.findFirst.mockResolvedValue({ id: 'item-1', contentType: 'URL', fileUrl: 'leftover' });
    prismaMock.item.deleteMany.mockResolvedValue({ count: 1 });

    await expect(deleteItem('item-1', 'user-1')).resolves.toEqual({ id: 'item-1', fileKey: null });
  });

  it('returns null without deleting when the item is missing or belongs to someone else', async () => {
    prismaMock.item.findFirst.mockResolvedValue(null);

    await expect(deleteItem('item-1', 'other-user')).resolves.toBeNull();
    expect(prismaMock.item.deleteMany).not.toHaveBeenCalled();
  });

  it('returns null when the item was deleted concurrently', async () => {
    prismaMock.item.findFirst.mockResolvedValue({ id: 'item-1', contentType: 'FILE', fileUrl: 'k' });
    prismaMock.item.deleteMany.mockResolvedValue({ count: 0 });

    await expect(deleteItem('item-1', 'user-1')).resolves.toBeNull();
  });

  it('propagates database errors', async () => {
    prismaMock.item.findFirst.mockResolvedValue({ id: 'item-1', contentType: 'TEXT', fileUrl: null });
    prismaMock.item.deleteMany.mockRejectedValue(new Error('db down'));

    await expect(deleteItem('item-1', 'user-1')).rejects.toThrow('db down');
  });
});

describe('getItemFile', () => {
  it('returns the key, name, size and type name scoped to the owner', async () => {
    prismaMock.item.findFirst.mockResolvedValue({
      fileUrl: 'users/user-1/file/1-a.pdf',
      fileName: 'a.pdf',
      fileSize: 42,
      itemType: { name: 'file' },
    });

    await expect(getItemFile('item-1', 'user-1')).resolves.toEqual({
      key: 'users/user-1/file/1-a.pdf',
      fileName: 'a.pdf',
      fileSize: 42,
      typeName: 'file',
    });
    expect(prismaMock.item.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'item-1', userId: 'user-1', contentType: 'FILE' } }),
    );
  });

  it('falls back to "file" when the item has no file name', async () => {
    prismaMock.item.findFirst.mockResolvedValue({ fileUrl: 'users/user-1/image/1-a.png', fileName: null, fileSize: null, itemType: { name: 'image' } });

    await expect(getItemFile('item-1', 'user-1')).resolves.toMatchObject({ fileName: 'file', fileSize: null });
  });

  it('returns null when there is no item or no file url', async () => {
    prismaMock.item.findFirst.mockResolvedValueOnce(null);
    await expect(getItemFile('x', 'user-1')).resolves.toBeNull();

    prismaMock.item.findFirst.mockResolvedValueOnce({ fileUrl: null, fileName: 'a', fileSize: 1, itemType: { name: 'file' } });
    await expect(getItemFile('x', 'user-1')).resolves.toBeNull();
  });

  it("returns null when the item's key points into another user's folder", async () => {
    prismaMock.item.findFirst.mockResolvedValue({
      fileUrl: 'users/user-b/file/1-secret.pdf',
      fileName: 'secret.pdf',
      fileSize: 10,
      itemType: { name: 'file' },
    });

    await expect(getItemFile('item-1', 'user-a')).resolves.toBeNull();
  });

  it('returns null for placeholder and prefix-lookalike keys', async () => {
    prismaMock.item.findFirst.mockResolvedValueOnce({ fileUrl: '#mock-url-pdf', fileName: 'a', fileSize: 1, itemType: { name: 'file' } });
    await expect(getItemFile('x', 'user-1')).resolves.toBeNull();

    // "user-10" starts with "user-1" but is a different folder
    prismaMock.item.findFirst.mockResolvedValueOnce({ fileUrl: 'users/user-10/file/1-a.pdf', fileName: 'a', fileSize: 1, itemType: { name: 'file' } });
    await expect(getItemFile('x', 'user-1')).resolves.toBeNull();
  });
});

describe('createItem', () => {
  const snippetData = {
    type: 'snippet' as const,
    title: 'Hook',
    description: 'desc',
    content: 'const x = 1;',
    language: 'ts',
    url: 'https://ignored.dev',
    tags: ['react', 'hooks'],
  };

  it('looks up the system type and creates the item with its tags for the user', async () => {
    prismaMock.itemType.findFirst.mockResolvedValue({ id: 'type-1' });
    prismaMock.item.create.mockResolvedValue(buildDbItem());

    const item = await createItem('user-1', snippetData);

    expect(prismaMock.itemType.findFirst).toHaveBeenCalledWith({
      where: { name: 'snippet', isSystem: true },
      select: { id: true },
    });
    const args = prismaMock.item.create.mock.calls[0][0];
    expect(args.data).toEqual({
      title: 'Hook',
      description: 'desc',
      contentType: 'TEXT',
      content: 'const x = 1;',
      language: 'ts',
      fileName: null,
      fileUrl: null,
      fileSize: null,
      url: null,
      userId: 'user-1',
      itemTypeId: 'type-1',
      tags: {
        create: [
          { tag: { connectOrCreate: { where: { name: 'react' }, create: { name: 'react' } } } },
          { tag: { connectOrCreate: { where: { name: 'hooks' }, create: { name: 'hooks' } } } },
        ],
      },
    });
    expect(item?.id).toBe('item-1');
    expect(item?.tags).toEqual([{ id: 'tag-1', name: 'react' }]);
  });

  it('stores a link as URL content and drops text fields', async () => {
    prismaMock.itemType.findFirst.mockResolvedValue({ id: 'type-link' });
    prismaMock.item.create.mockResolvedValue(buildDbItem({ contentType: 'URL' }));

    await createItem('user-1', { ...snippetData, type: 'link', url: 'https://nextjs.org' });

    const { data } = prismaMock.item.create.mock.calls[0][0];
    expect(data).toMatchObject({ contentType: 'URL', url: 'https://nextjs.org', content: null, language: null });
  });

  it('stores the file name for a snippet', async () => {
    prismaMock.itemType.findFirst.mockResolvedValue({ id: 'type-1' });
    prismaMock.item.create.mockResolvedValue(buildDbItem());

    await createItem('user-1', { ...snippetData, fileName: 'hook.ts' });

    const { data } = prismaMock.item.create.mock.calls[0][0];
    expect(data).toMatchObject({ fileName: 'hook.ts' });
  });

  it('drops the file name for types other than snippet', async () => {
    prismaMock.itemType.findFirst.mockResolvedValue({ id: 'type-command' });
    prismaMock.item.create.mockResolvedValue(buildDbItem());

    await createItem('user-1', { ...snippetData, type: 'command', language: 'bash', fileName: 'run.sh' });

    const { data } = prismaMock.item.create.mock.calls[0][0];
    expect(data).toMatchObject({ fileName: null, language: 'bash' });
  });

  it('keeps content but drops language for a prompt', async () => {
    prismaMock.itemType.findFirst.mockResolvedValue({ id: 'type-prompt' });
    prismaMock.item.create.mockResolvedValue(buildDbItem());

    await createItem('user-1', { ...snippetData, type: 'prompt' });

    const { data } = prismaMock.item.create.mock.calls[0][0];
    expect(data).toMatchObject({ contentType: 'TEXT', content: 'const x = 1;', language: null, url: null });
  });

  it('stores missing optional fields as null and creates no tags', async () => {
    prismaMock.itemType.findFirst.mockResolvedValue({ id: 'type-note' });
    prismaMock.item.create.mockResolvedValue(buildDbItem());

    await createItem('user-1', { type: 'note', title: 'N', tags: [] });

    const { data } = prismaMock.item.create.mock.calls[0][0];
    expect(data).toMatchObject({ description: null, content: null, language: null, url: null, tags: { create: [] } });
  });

  it('stores an upload as FILE content with its key, name and size', async () => {
    prismaMock.itemType.findFirst.mockResolvedValue({ id: 'type-file' });
    prismaMock.item.create.mockResolvedValue(buildDbItem());

    await createItem(
      'user-1',
      { type: 'file', title: 'Doc', content: 'ignored', tags: [] },
      { key: 'users/user-1/file/1-a.pdf', fileName: 'a.pdf', fileSize: 1234 },
    );

    const { data } = prismaMock.item.create.mock.calls[0][0];
    expect(data).toMatchObject({
      contentType: 'FILE',
      fileUrl: 'users/user-1/file/1-a.pdf',
      fileName: 'a.pdf',
      fileSize: 1234,
      content: null,
      url: null,
    });
  });

  it('ignores an upload for types that are not file / image', async () => {
    prismaMock.itemType.findFirst.mockResolvedValue({ id: 'type-1' });
    prismaMock.item.create.mockResolvedValue(buildDbItem());

    await createItem('user-1', snippetData, { key: 'k', fileName: 'a.pdf', fileSize: 1 });

    const { data } = prismaMock.item.create.mock.calls[0][0];
    expect(data).toMatchObject({ contentType: 'TEXT', fileUrl: null, fileSize: null, fileName: null });
  });

  it('returns null and creates nothing when the system type is missing', async () => {
    prismaMock.itemType.findFirst.mockResolvedValue(null);

    await expect(createItem('user-1', snippetData)).resolves.toBeNull();
    expect(prismaMock.item.create).not.toHaveBeenCalled();
  });

  it('propagates database errors', async () => {
    prismaMock.itemType.findFirst.mockResolvedValue({ id: 'type-1' });
    prismaMock.item.create.mockRejectedValue(new Error('db down'));

    await expect(createItem('user-1', snippetData)).rejects.toThrow('db down');
  });
});
