'use client';

import React, { useCallback, useState } from 'react';
import { ImageOff, Pin, Star } from 'lucide-react';
import type { ItemSummary } from '@/types/dashboard';
import { getItemFileUrl } from '@/lib/item-api';
import { DynamicIcon } from './DynamicIcon';
import { BASE_CARD_INTERACTION_CLASSES } from './ItemCard';

interface ImageCardProps {
  item: ItemSummary;
  onSelect: (item: ItemSummary) => void;
  onToggleFavorite?: (id: string, e: React.MouseEvent) => void;
  onTogglePin?: (id: string, e: React.MouseEvent) => void;
}

type ImageStatus = 'loading' | 'loaded' | 'error';

// Gallery card for image items: a 16:9 thumbnail (cropped to fill) with a subtle
// zoom on hover, then the title row with pin / favorite. Items without an uploaded
// file (seeded placeholders) never request the thumbnail.
export default function ImageCard({ item, onSelect, onToggleFavorite, onTogglePin }: ImageCardProps) {
  const [status, setStatus] = useState<ImageStatus>(item.hasFile ? 'loading' : 'error');
  const cardStyle = {
    borderLeftColor: item.itemType.color,
    '--card-color': item.itemType.color,
  } as React.CSSProperties;

  // The image can finish loading before hydration attaches onLoad / onError
  const checkLoaded = useCallback((img: HTMLImageElement | null) => {
    if (!img?.complete) return;
    setStatus(img.naturalWidth > 0 ? 'loaded' : 'error');
  }, []);

  return (
    <div
      onClick={() => onSelect(item)}
      data-item-card
      style={cardStyle}
      className={`${BASE_CARD_INTERACTION_CLASSES} flex h-full flex-col overflow-hidden bg-zinc-900/40 border-zinc-800/80 hover:bg-[color-mix(in_srgb,var(--card-color)_8%,rgba(24,24,27,0.65))]`}
    >
      <div className="relative aspect-video overflow-hidden border-b border-zinc-800/60 bg-zinc-950/70">
        {status === 'loading' && (
          <div className="absolute inset-0 animate-pulse bg-zinc-800/50" aria-hidden="true" />
        )}
        {status === 'error' ? (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 bg-[color-mix(in_srgb,var(--card-color)_6%,transparent)] text-zinc-500">
            <ImageOff className="h-5 w-5" aria-hidden="true" />
            <span className="text-[11px]">Preview unavailable</span>
          </div>
        ) : (
          // Served by the app's own auth-checked proxy; next/image would need a loader for it
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={checkLoaded}
            src={getItemFileUrl(item.id, { thumbnail: true })}
            alt={item.title}
            loading="lazy"
            decoding="async"
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('error')}
            className={`h-full w-full object-cover transition-[transform,opacity] duration-300 group-hover:scale-105 ${
              status === 'loaded' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex shrink-0 items-center justify-center rounded-md p-1.5 text-(--card-color) bg-[color-mix(in_srgb,var(--card-color)_8%,transparent)]">
            <DynamicIcon name={item.itemType.icon} className="h-3.5 w-3.5" />
          </span>
          <h3
            className="truncate text-sm font-semibold text-zinc-200 transition-colors group-hover:text-white"
            title={item.title}
          >
            {item.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-0.5 opacity-40 transition-opacity group-hover:opacity-100">
          {onTogglePin && (
            <button
              type="button"
              onClick={(e) => onTogglePin(item.id, e)}
              aria-label={item.isPinned ? 'Unpin item' : 'Pin item'}
              aria-pressed={item.isPinned}
              title={item.isPinned ? 'Unpin' : 'Pin'}
              className={`rounded-md p-1.5 transition-colors hover:bg-zinc-800 ${
                item.isPinned ? 'text-blue-500' : 'text-zinc-500'
              }`}
            >
              <Pin className={`h-3.5 w-3.5 ${item.isPinned ? 'fill-blue-500/20' : ''}`} />
            </button>
          )}
          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => onToggleFavorite(item.id, e)}
              aria-label={item.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              aria-pressed={item.isFavorite}
              title={item.isFavorite ? 'Unfavorite' : 'Favorite'}
              className={`rounded-md p-1.5 transition-colors hover:bg-zinc-800 ${
                item.isFavorite ? 'text-yellow-500' : 'text-zinc-500'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${item.isFavorite ? 'fill-yellow-500/20' : ''}`} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
