'use client';

import { useEffect, useState } from 'react';
import { Item } from '@/types/dashboard';

interface ItemDetailResult {
  id: string;
  item: Item | null;
  error: string | null;
}

export interface UseItemDetail {
  item: Item | null;
  error: string | null;
  isLoading: boolean;
}

// Fetches an item's full detail from /api/items/[id]. Pass null to skip fetching.
// The result is keyed by id, so a stale response is never shown for a different item.
export function useItemDetail(id: string | null): UseItemDetail {
  const [result, setResult] = useState<ItemDetailResult | null>(null);

  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    fetch(`/api/items/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          const body: { error?: string } | null = await res.json().catch(() => null);
          throw new Error(body?.error ?? `Request failed (${res.status})`);
        }
        return (await res.json()) as Item;
      })
      .then((item) => setResult({ id, item, error: null }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          id,
          item: null,
          error: err instanceof Error ? err.message : 'Failed to load item',
        });
      });

    return () => controller.abort();
  }, [id]);

  const current = id && result?.id === id ? result : null;

  return {
    item: current?.item ?? null,
    error: current?.error ?? null,
    isLoading: Boolean(id) && !current,
  };
}
