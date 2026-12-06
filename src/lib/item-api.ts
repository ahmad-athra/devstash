import { Item } from '@/types/dashboard';
import type { CreateItemFieldErrors, CreateItemInput } from '@/lib/item-schema';

// URL of a file / image item's file on the download proxy (GET /api/items/[id]/file).
// `download` asks for the original as an attachment; `thumbnail` for an image's small
// preview version; `preview` for a PDF shown inline or a text file as plain text;
// otherwise images are served inline.
export function getItemFileUrl(
  id: string,
  options: { download?: boolean; thumbnail?: boolean; preview?: boolean } = {},
): string {
  const url = `/api/items/${encodeURIComponent(id)}/file`;
  if (options.download) return `${url}?download=1`;
  if (options.thumbnail) return `${url}?variant=thumb`;
  if (options.preview) return `${url}?preview=1`;
  return url;
}

// Fetches an item's full detail from GET /api/items/[id] (browser only).
// Throws an Error with the API's message (or the HTTP status) when the request fails.
export async function fetchItemDetail(id: string, signal?: AbortSignal): Promise<Item> {
  const res = await fetch(`/api/items/${encodeURIComponent(id)}`, { signal });

  if (!res.ok) {
    const body: { error?: string } | null = await res.json().catch(() => null);
    throw new Error(body?.error ?? `Request failed (${res.status})`);
  }

  return (await res.json()) as Item;
}

export type CreateFileItemResponse =
  | { success: true; data: Item; error?: undefined }
  | { success: false; data?: undefined; error: string; fieldErrors?: CreateItemFieldErrors };

interface CreateFileItemOptions {
  /** Upload progress, 0-100 */
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

// Creates a file / image item with its file through POST /api/items (browser only).
// Uses XHR because fetch can't report upload progress. Never throws for HTTP errors;
// rejects only when the request is aborted.
export function createFileItemRequest(
  payload: CreateItemInput,
  file: File,
  { onProgress, signal }: CreateFileItemOptions = {},
): Promise<CreateFileItemResponse> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('data', JSON.stringify(payload));
    form.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/items');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      let body: { error?: string; message?: string; fieldErrors?: CreateItemFieldErrors } | Item | null = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        body = null;
      }
      if (xhr.status === 201 && body) {
        resolve({ success: true, data: body as Item });
        return;
      }
      const errorBody = (body ?? {}) as { error?: string; message?: string; fieldErrors?: CreateItemFieldErrors };
      const fallback = xhr.status === 413 ? 'The file is too large' : 'Could not create the item. Please try again.';
      resolve({ success: false, error: errorBody.error ?? errorBody.message ?? fallback, fieldErrors: errorBody.fieldErrors });
    };
    xhr.onerror = () => resolve({ success: false, error: 'Upload failed. Check your connection and try again.' });
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'));
    signal?.addEventListener('abort', () => xhr.abort(), { once: true });

    xhr.send(form);
  });
}
