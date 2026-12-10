import bcrypt from 'bcryptjs';
import { prisma } from '../prisma';
import { getThumbnailKey, isOwnStorageKey } from '../file-upload';
import { deleteFiles } from '../storage';

// Delete a user and everything they own. The database cascade removes their
// accounts, sessions, items and collections; uploaded files and thumbnails are
// removed from storage afterwards. The file keys are read before the user is
// deleted, because the cascade takes the items with it. A storage failure is
// logged with the user id (for a manual cleanup) and does not undo the deletion.
// Returns false when the user doesn't exist.
export async function deleteUserAccount(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) return false;

  const items = await prisma.item.findMany({
    where: { userId, fileUrl: { not: null } },
    select: { fileUrl: true },
  });
  // Placeholder fileUrls (older demo data) and keys outside the user's folder are skipped
  const keys = items
    .map((item) => item.fileUrl)
    .filter((key): key is string => isOwnStorageKey(key, userId))
    .flatMap((key) => [key, getThumbnailKey(key)]);

  await prisma.user.delete({ where: { id: userId } });

  if (keys.length > 0) {
    try {
      await deleteFiles(keys);
    } catch (error) {
      console.error('[USER_DELETE_FILES]', userId, keys, error);
    }
  }

  return true;
}

export type ChangePasswordResult = 'ok' | 'not_found' | 'no_password' | 'invalid_current';

// Change a credentials user's password after checking the current one.
// OAuth-only users have no password to change.
export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordResult> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { password: true } });
  if (!user) return 'not_found';
  if (!user.password) return 'no_password';

  const isValid = await bcrypt.compare(currentPassword, user.password);
  if (!isValid) return 'invalid_current';

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: userId }, data: { password: hashedPassword } });
  return 'ok';
}
