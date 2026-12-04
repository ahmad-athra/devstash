import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createItem, uploadFile, deleteFiles, createThumbnail } = vi.hoisted(() => ({
  createItem: vi.fn(),
  uploadFile: vi.fn(),
  deleteFiles: vi.fn(),
  createThumbnail: vi.fn(),
}));

vi.mock('./db/items', () => ({ createItem }));
vi.mock('./storage', () => ({ uploadFile, deleteFiles }));
vi.mock('./thumbnail', () => ({ createThumbnail }));

import { createFileItem } from './file-items';
import type { Item } from '@/types/dashboard';

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const PDF_BYTES = new TextEncoder().encode('%PDF-1.4 hello');
const THUMB_BYTES = new Uint8Array([9, 9, 9]);
const KEY_PATTERN = /^users\/user-1\/(image|file)\/[0-9a-f-]{36}-/;

const makeFile = (bytes: Uint8Array, name: string, type: string) => new File([bytes as BlobPart], name, { type });
const imageFile = () => makeFile(PNG_BYTES, 'photo.png', 'image/png');
const pdfFile = () => makeFile(PDF_BYTES, 'report.pdf', 'application/pdf');

const imagePayload = { type: 'image', title: 'Photo', tags: [] };
const filePayload = { type: 'file', title: 'Report', tags: [] };
const created = { id: 'item-1' } as Item;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  uploadFile.mockResolvedValue(undefined);
  deleteFiles.mockResolvedValue(undefined);
  createThumbnail.mockResolvedValue(THUMB_BYTES);
  createItem.mockResolvedValue(created);
});

function expectNothingStored() {
  expect(uploadFile).not.toHaveBeenCalled();
  expect(createItem).not.toHaveBeenCalled();
}

describe('createFileItem validation', () => {
  it('rejects an invalid payload with field errors', async () => {
    const result = await createFileItem('user-1', { type: 'image', title: '  ', tags: [] }, imageFile());

    expect(result).toEqual({
      success: false,
      status: 400,
      error: 'Title is required',
      fieldErrors: { title: ['Title is required'] },
    });
    expectNothingStored();
  });

  it('rejects a type that has no upload', async () => {
    const result = await createFileItem('user-1', { type: 'note', title: 'N', tags: [] }, pdfFile());

    expect(result).toMatchObject({
      success: false,
      status: 400,
      fieldErrors: { type: ['Only file and image items have an upload'] },
    });
    expectNothingStored();
  });

  it('rejects an extension that does not match the kind', async () => {
    const result = await createFileItem('user-1', imagePayload, pdfFile());

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.status).toBe(400);
      expect(result.fieldErrors?.file).toHaveLength(1);
    }
    expectNothingStored();
  });

  it('rejects an empty file', async () => {
    const result = await createFileItem('user-1', filePayload, makeFile(new Uint8Array(), 'a.txt', 'text/plain'));

    expect(result).toMatchObject({ success: false, error: 'The file is empty', fieldErrors: { file: ['The file is empty'] } });
    expectNothingStored();
  });

  it('rejects a file over the size limit for its kind', async () => {
    const big = makeFile(new Uint8Array(5 * 1024 * 1024 + 1), 'big.png', 'image/png');

    const result = await createFileItem('user-1', imagePayload, big);

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toBe('Images can be up to 5 MB');
    expectNothingStored();
  });

  it('rejects content that does not match the extension', async () => {
    const fake = makeFile(new TextEncoder().encode('<html>not a png</html>'), 'photo.png', 'image/png');

    const result = await createFileItem('user-1', imagePayload, fake);

    expect(result).toMatchObject({
      success: false,
      status: 400,
      fieldErrors: { file: ["The file content doesn't match its type"] },
    });
    expect(createThumbnail).not.toHaveBeenCalled();
    expectNothingStored();
  });

  it('returns a file error when the thumbnail cannot be made', async () => {
    createThumbnail.mockRejectedValue(new Error('bad image'));

    const result = await createFileItem('user-1', imagePayload, imageFile());

    expect(result).toMatchObject({ success: false, status: 400, fieldErrors: { file: [expect.stringContaining('damaged')] } });
    expectNothingStored();
  });
});

describe('createFileItem success', () => {
  it('uploads an image and its thumbnail, then creates the item', async () => {
    const result = await createFileItem('user-1', imagePayload, imageFile());

    expect(result).toEqual({ success: true, data: created });
    expect(uploadFile).toHaveBeenCalledTimes(2);
    const [key, body, mime] = uploadFile.mock.calls[0];
    expect(key).toMatch(KEY_PATTERN);
    expect(key).toMatch(/-photo\.png$/);
    expect(Array.from(body as Uint8Array)).toEqual(Array.from(PNG_BYTES));
    expect(mime).toBe('image/png');
    expect(uploadFile).toHaveBeenNthCalledWith(2, `${key}.thumb.webp`, THUMB_BYTES, 'image/webp');
    expect(createItem).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ type: 'image', title: 'Photo' }),
      { key, fileName: 'photo.png', fileSize: PNG_BYTES.length },
    );
    expect(deleteFiles).not.toHaveBeenCalled();
  });

  it('uploads a file without a thumbnail', async () => {
    const result = await createFileItem('user-1', filePayload, pdfFile());

    expect(result).toEqual({ success: true, data: created });
    expect(createThumbnail).not.toHaveBeenCalled();
    expect(uploadFile).toHaveBeenCalledTimes(1);
    const [key, , mime] = uploadFile.mock.calls[0];
    expect(key).toMatch(/^users\/user-1\/file\//);
    expect(mime).toBe('application/pdf');
    expect(createItem).toHaveBeenCalledWith('user-1', expect.objectContaining({ type: 'file' }), {
      key,
      fileName: 'report.pdf',
      fileSize: PDF_BYTES.length,
    });
  });

  it('trims the file name', async () => {
    await createFileItem('user-1', filePayload, makeFile(PDF_BYTES, '  report.pdf ', 'application/pdf'));

    expect(createItem.mock.calls[0][2]).toMatchObject({ fileName: 'report.pdf' });
  });
});

describe('createFileItem cleanup', () => {
  it('removes both files when the item type is not found', async () => {
    createItem.mockResolvedValue(null);

    const result = await createFileItem('user-1', imagePayload, imageFile());

    expect(result).toMatchObject({ success: false, status: 400, error: 'Item type not found' });
    const key = uploadFile.mock.calls[0][0] as string;
    expect(deleteFiles).toHaveBeenCalledWith([key, `${key}.thumb.webp`]);
  });

  it('removes the original and rethrows when the thumbnail upload fails', async () => {
    const failure = new Error('storage down');
    uploadFile.mockResolvedValueOnce(undefined).mockRejectedValueOnce(failure);

    await expect(createFileItem('user-1', imagePayload, imageFile())).rejects.toBe(failure);

    const key = uploadFile.mock.calls[0][0] as string;
    expect(deleteFiles).toHaveBeenCalledWith([key]);
    expect(createItem).not.toHaveBeenCalled();
  });

  it('removes nothing when the first upload fails', async () => {
    const failure = new Error('storage down');
    uploadFile.mockRejectedValue(failure);

    await expect(createFileItem('user-1', filePayload, pdfFile())).rejects.toBe(failure);

    expect(deleteFiles).not.toHaveBeenCalled();
  });

  it('removes both files and rethrows when createItem throws', async () => {
    const failure = new Error('db down');
    createItem.mockRejectedValue(failure);

    await expect(createFileItem('user-1', imagePayload, imageFile())).rejects.toBe(failure);

    const key = uploadFile.mock.calls[0][0] as string;
    expect(deleteFiles).toHaveBeenCalledWith([key, `${key}.thumb.webp`]);
  });

  it('logs a failed cleanup without masking the original error', async () => {
    const failure = new Error('db down');
    createItem.mockRejectedValue(failure);
    deleteFiles.mockRejectedValue(new Error('cleanup failed'));

    await expect(createFileItem('user-1', filePayload, pdfFile())).rejects.toBe(failure);

    expect(console.error).toHaveBeenCalledWith('[FILE_ITEM_CLEANUP]', expect.any(Array), expect.any(Error));
  });

  it('logs a failed cleanup and still returns the not-found result', async () => {
    createItem.mockResolvedValue(null);
    deleteFiles.mockRejectedValue(new Error('cleanup failed'));

    const result = await createFileItem('user-1', filePayload, pdfFile());

    expect(result).toMatchObject({ success: false, error: 'Item type not found' });
    expect(console.error).toHaveBeenCalled();
  });
});
