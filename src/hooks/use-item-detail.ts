'use client';

import { useEffect, useRef, useState } from 'react';
import { Item } from '@/types/dashboard';
import { fetchItemDetail } from '@/lib/item-api';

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
// `onLoaded` runs with each successful response (e.g. to cache it).
export function useItemDetail(id: string | null, onLoaded?: (item: Item) => void): UseItemDetail {
  const [result, setResult] = useState<ItemDetailResult | null>(null);
  const onLoadedRef = useRef(onLoaded);
  useEffect(() => {
    onLoadedRef.current = onLoaded;
  }, [onLoaded]);

  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    fetchItemDetail(id, controller.signal)
      .then((item) => {
        setResult({ id, item, error: null });
        onLoadedRef.current?.(item);
      })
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
