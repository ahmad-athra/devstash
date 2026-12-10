import { beforeEach, describe, expect, it, vi } from 'vitest';

const { prismaMock, deleteFiles, bcryptMock } = vi.hoisted(() => ({
  prismaMock: {
    user: { findUnique: vi.fn(), delete: vi.fn(), update: vi.fn() },
    item: { findMany: vi.fn() },
  },
  deleteFiles: vi.fn(),
  bcryptMock: { compare: vi.fn(), hash: vi.fn() },
}));

vi.mock('../prisma', () => ({ prisma: prismaMock }));
vi.mock('../storage', () => ({ deleteFiles }));
vi.mock('bcryptjs', () => ({ default: bcryptMock }));

import { changeUserPassword, deleteUserAccount } from './users';

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('deleteUserAccount', () => {
  it("deletes the user, then the user's files and thumbnails", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'u1' });
    prismaMock.item.findMany.mockResolvedValue([
      { fileUrl: 'users/u1/image/1-a.png' },
      { fileUrl: 'users/u1/file/2-b.pdf' },
    ]);

    await expect(deleteUserAccount('u1')).resolves.toBe(true);

    expect(prismaMock.item.findMany).toHaveBeenCalledWith({
      where: { userId: 'u1', fileUrl: { not: null } },
      select: { fileUrl: true },
    });
    expect(prismaMock.user.delete).toHaveBeenCalledWith({ where: { id: 'u1' } });
    expect(deleteFiles).toHaveBeenCalledWith([
      'users/u1/image/1-a.png',
      'users/u1/image/1-a.png.thumb.webp',
      'users/u1/file/2-b.pdf',
      'users/u1/file/2-b.pdf.thumb.webp',
    ]);
    // Keys are read before the cascade removes the items
    expect(prismaMock.item.findMany.mock.invocationCallOrder[0]).toBeLessThan(
      prismaMock.user.delete.mock.invocationCallOrder[0],
    );
  });

  it('does not touch storage when the user has no files', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'u1' });
    prismaMock.item.findMany.mockResolvedValue([]);

    await expect(deleteUserAccount('u1')).resolves.toBe(true);

    expect(prismaMock.user.delete).toHaveBeenCalled();
    expect(deleteFiles).not.toHaveBeenCalled();
  });

  it("skips placeholder fileUrls and keys outside the user's folder", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'u1' });
    prismaMock.item.findMany.mockResolvedValue([
      { fileUrl: '#mock-url-png' },
      { fileUrl: 'users/u2/file/1-x.pdf' },
      { fileUrl: 'users/u1/file/3-c.txt' },
    ]);

    await deleteUserAccount('u1');

    expect(deleteFiles).toHaveBeenCalledWith(['users/u1/file/3-c.txt', 'users/u1/file/3-c.txt.thumb.webp']);
  });

  it('still deletes the user when storage fails, and logs the user id', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'u1' });
    prismaMock.item.findMany.mockResolvedValue([{ fileUrl: 'users/u1/file/1-a.pdf' }]);
    deleteFiles.mockRejectedValue(new Error('storage down'));

    await expect(deleteUserAccount('u1')).resolves.toBe(true);

    expect(prismaMock.user.delete).toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith('[USER_DELETE_FILES]', 'u1', expect.any(Array), expect.any(Error));
  });

  it('returns false and deletes nothing when the user does not exist', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);

    await expect(deleteUserAccount('missing')).resolves.toBe(false);

    expect(prismaMock.user.delete).not.toHaveBeenCalled();
    expect(deleteFiles).not.toHaveBeenCalled();
  });
});

describe('changeUserPassword', () => {
  it('hashes and stores the new password when the current one matches', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ password: 'old-hash' });
    bcryptMock.compare.mockResolvedValue(true);
    bcryptMock.hash.mockResolvedValue('new-hash');

    await expect(changeUserPassword('u1', 'old-pass', 'new-pass')).resolves.toBe('ok');

    expect(bcryptMock.compare).toHaveBeenCalledWith('old-pass', 'old-hash');
    expect(prismaMock.user.update).toHaveBeenCalledWith({ where: { id: 'u1' }, data: { password: 'new-hash' } });
  });

  it('rejects a wrong current password without updating', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ password: 'old-hash' });
    bcryptMock.compare.mockResolvedValue(false);

    await expect(changeUserPassword('u1', 'wrong', 'new-pass')).resolves.toBe('invalid_current');
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it('reports OAuth-only users and missing users', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({ password: null });
    await expect(changeUserPassword('u1', 'a', 'new-pass')).resolves.toBe('no_password');

    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    await expect(changeUserPassword('u1', 'a', 'new-pass')).resolves.toBe('not_found');

    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });
});
