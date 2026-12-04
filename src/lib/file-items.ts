import { randomUUID } from 'node:crypto';
import { createItem } from './db/items';
import {
  buildStorageKey,
  getStoredMimeType,
  getThumbnailKey,
  isUploadKind,
  matchesFileSignature,
  THUMBNAIL_MIME_TYPE,
  validateUploadFile,
} from './file-upload';
import { createItemSchema, toFieldErrors, type CreateItemFieldErrors, type CreateItemInput } from './item-schema';
import { deleteFiles, uploadFile } from './storage';
import { createThumbnail } from './thumbnail';
import type { Item } from '@/types/dashboard';

export type CreateFileItemResult =
  | { success: true; data: Item }
  | { success: false; status: number; error: string; fieldErrors?: CreateItemFieldErrors };

const invalid = (error: string, fieldErrors?: CreateItemFieldErrors): CreateFileItemResult => ({
  success: false,
  status: 400,
  error,
  fieldErrors,
});

const fileError = (error: string) => invalid(error, { file: [error] });

// Creates a file / image item together with its file, for POST /api/items.
// Nothing is stored until the item data and the file have passed every check;
// images also get a thumbnail. If the item can't be saved, the stored files are
// removed again so no orphan is left in storage. Storage / database outages throw.
export async function createFileItem(userId: string, payload: unknown, file: File): Promise<CreateFileItemResult> {
  const parsed = createItemSchema.safeParse(payload);
  if (!parsed.success) {
    return invalid(parsed.error.issues[0]?.message ?? 'Invalid item data', toFieldErrors<keyof CreateItemInput>(parsed.error.issues));
  }
  const data = parsed.data;
  const kind = data.type;
  if (!isUploadKind(kind)) {
    return invalid('Only file and image items have an upload', { type: ['Only file and image items have an upload'] });
  }

  const fileName = file.name.trim();
  const problem = validateUploadFile({ name: fileName, size: file.size, type: file.type }, kind);
  if (problem) return fileError(problem);

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesFileSignature(fileName, bytes)) {
    return fileError("The file content doesn't match its type");
  }

  let thumbnail: Uint8Array | null = null;
  if (kind === 'image') {
    try {
      thumbnail = await createThumbnail(bytes);
    } catch {
      return fileError("The image couldn't be read. It may be damaged.");
    }
  }

  const key = buildStorageKey(userId, kind, randomUUID(), fileName);
  const storedKeys: string[] = [];
  try {
    await uploadFile(key, bytes, getStoredMimeType(fileName));
    storedKeys.push(key);
    if (thumbnail) {
      const thumbnailKey = getThumbnailKey(key);
      await uploadFile(thumbnailKey, thumbnail, THUMBNAIL_MIME_TYPE);
      storedKeys.push(thumbnailKey);
    }

    const created = await createItem(userId, data, { key, fileName, fileSize: bytes.byteLength });
    if (!created) {
      await removeStoredFiles(storedKeys);
      return invalid('Item type not found');
    }
    return { success: true, data: created };
  } catch (error) {
    await removeStoredFiles(storedKeys);
    throw error;
  }
}

// Best effort: a failed cleanup is logged, the original error is what matters
async function removeStoredFiles(keys: string[]) {
  if (keys.length === 0) return;
  try {
    await deleteFiles(keys);
  } catch (error) {
    console.error('[FILE_ITEM_CLEANUP]', keys, error);
  }
}
