import { Item } from '@/types/dashboard';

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
