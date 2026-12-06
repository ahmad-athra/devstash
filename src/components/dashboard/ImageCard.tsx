'use client';

import React, { useCallback, useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { ItemSummary } from '@/types/dashboard';
import { getItemFileUrl } from '@/lib/item-api';
import { DynamicIcon } from './DynamicIcon';
import { BASE_CARD_INTERACTION_CLASSES, GRID_CARD_HEIGHT } from './ItemCard';
import { CARD_ACTIONS_REVEAL, CardTags, FavoriteButton, PinButton } from './CardParts';

interface ImageCardProps {
  item: ItemSummary;
  onSelect: (item: ItemSummary) => void;
  onToggleFavorite?: (id: string, e: React.MouseEvent) => void;
  onTogglePin?: (id: string, e: React.MouseEvent) => void;
  /** gallery: 16:9 thumbnail, title row below (image-only lists); fill: same height and anatomy as ItemCard (mixed lists) */
  layout?: 'gallery' | 'fill';
}

type ImageStatus = 'loading' | 'loaded' | 'error';

// Card for image items. Gallery: a 16:9 thumbnail (cropped to fill) with a subtle zoom on
// hover, then the title row with pin / favorite. Fill: the thumbnail fills a card as tall as
// ItemCard, with the same header on top and tags / date at the bottom, over dark scrims.
// Items without an uploaded file (seeded placeholders) never request the thumbnail.
export default function ImageCard({
  item,
  onSelect,
  onToggleFavorite,
  onTogglePin,
  layout = 'gallery',
}: ImageCardProps) {
  const isFill = layout === 'fill';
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

  const thumbnail = (
    <>
      {status === 'loading' && <div className="absolute inset-0 animate-pulse bg-zinc-800/50" aria-hidden="true" />}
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
    </>
  );

  const header = (
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex shrink-0 items-center justify-center rounded-md p-1.5 text-(--card-color) bg-[color-mix(in_srgb,var(--card-color)_8%,transparent)]">
          <DynamicIcon name={item.itemType.icon} className="h-3.5 w-3.5" />
        </span>
        <h3
          className={`truncate text-sm font-semibold transition-colors group-hover:text-white ${isFill ? 'text-white' : 'text-zinc-200'}`}
          title={item.title}
        >
          {item.title}
        </h3>
      </div>

      <div className={`flex shrink-0 items-center gap-0.5 ${CARD_ACTIONS_REVEAL}`}>
        {onTogglePin && <PinButton active={item.isPinned} onClick={(e) => onTogglePin(item.id, e)} />}
        {onToggleFavorite && <FavoriteButton active={item.isFavorite} onClick={(e) => onToggleFavorite(item.id, e)} />}
      </div>
    </div>
  );

  if (isFill) {
    const formattedDate = new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    return (
      <div
        onClick={() => onSelect(item)}
        data-item-card
        style={cardStyle}
        className={`${BASE_CARD_INTERACTION_CLASSES} relative ${GRID_CARD_HEIGHT} overflow-hidden bg-zinc-900/40 border-zinc-800/80`}
      >
        <div className="absolute inset-0 bg-zinc-950/70">{thumbnail}</div>
        <div className="absolute inset-x-0 top-0 bg-linear-to-b from-black/75 via-black/40 to-transparent px-4 pt-4 pb-8">
          {header}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-linear-to-t from-black/75 via-black/40 to-transparent px-4 pt-8 pb-3 text-[10px] text-zinc-300">
          <CardTags tags={item.tags} className="max-w-[70%]" />
          <span className="ml-auto shrink-0 select-none font-mono">{formattedDate}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => onSelect(item)}
      data-item-card
      style={cardStyle}
      className={`${BASE_CARD_INTERACTION_CLASSES} flex h-full flex-col overflow-hidden bg-zinc-900/40 border-zinc-800/80 hover:bg-[color-mix(in_srgb,var(--card-color)_8%,rgba(24,24,27,0.65))]`}
    >
      <div className="relative aspect-video overflow-hidden border-b border-zinc-800/60 bg-zinc-950/70">{thumbnail}</div>
      <div className="px-3 py-2.5">{header}</div>
    </div>
  );
}
