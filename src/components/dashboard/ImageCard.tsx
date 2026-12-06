'use client';

import React, { useCallback, useState } from 'react';
import { ImageOff, Info } from 'lucide-react';
import type { ItemSummary } from '@/types/dashboard';
import { getItemFileUrl } from '@/lib/item-api';
import { DynamicIcon } from './DynamicIcon';
import { BASE_CARD_INTERACTION_CLASSES, GRID_CARD_HEIGHT } from './ItemCard';
import { CARD_ACTION, CARD_ACTION_ON_IMAGE, CARD_ACTIONS_REVEAL, CardDate, CardTags, FavoriteButton, GLASS_PILL, PinButton } from './CardParts';
import FileDownloadButton from './file-preview/FileDownloadButton';
import ImagePreviewButton from './file-preview/ImagePreviewButton';

interface ImageCardProps {
  item: ItemSummary;
  onSelect: (item: ItemSummary) => void;
  onToggleFavorite?: (id: string, e: React.MouseEvent) => void;
  onTogglePin?: (id: string, e: React.MouseEvent) => void;
  /** gallery: 16:9 thumbnail, title row below (image-only lists); fill: same height and anatomy as ItemCard (mixed lists) */
  layout?: 'gallery' | 'fill';
}

type ImageStatus = 'loading' | 'loaded' | 'error';

// Chips over an image get a dark backing so their colored text stays readable
const CHIP_ON_IMAGE = 'bg-black/60! backdrop-blur-sm';

// Card for image items. Gallery: a 16:9 thumbnail (cropped to fill) with a subtle zoom on hover,
// then the title row with pin / favorite. Fill: the thumbnail fills a card as tall as ItemCard,
// with the same header on top and tags / actions / date at the bottom. Controls drawn on the
// image sit on frosted pills, so they stay readable on bright and dark images alike.
// Quick actions: Preview (fullscreen), Download, and Info to show the description (hover shows it too).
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
  const [showInfo, setShowInfo] = useState(false);
  const hasFile = Boolean(item.hasFile);
  const fileName = item.fileName || item.title;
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

  // Description over the bottom of the image: on hover, keyboard focus or the Info toggle
  const description = item.description ? (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 via-black/75 to-transparent px-4 pt-10 transition-opacity duration-200 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100 ${
        isFill ? 'pb-14' : 'pb-12'
      } ${showInfo ? 'opacity-100' : 'opacity-0'}`}
    >
      <p className="line-clamp-3 text-xs leading-relaxed text-white/90">{item.description}</p>
    </div>
  ) : null;

  const quickActions = (
    <>
      {item.description && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setShowInfo((value) => !value);
          }}
          aria-pressed={showInfo}
          aria-label={showInfo ? 'Hide description' : 'Show description'}
          title={showInfo ? 'Hide description' : 'Show description'}
          className={`${CARD_ACTION_ON_IMAGE} ${showInfo ? 'bg-white/15 text-white' : ''}`}
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
      <ImagePreviewButton
        itemId={item.id}
        title={item.title}
        fileName={fileName}
        hasFile={hasFile}
        color={item.itemType.color}
        className={CARD_ACTION_ON_IMAGE}
      />
      <FileDownloadButton
        itemId={item.id}
        fileName={fileName}
        hasFile={hasFile}
        className={CARD_ACTION_ON_IMAGE}
        iconClassName="h-3.5 w-3.5"
      />
    </>
  );

  const typeTile = (
    <span className="flex shrink-0 items-center justify-center rounded-md p-1.5 text-(--card-color) bg-[color-mix(in_srgb,var(--card-color)_8%,transparent)]">
      <DynamicIcon name={item.itemType.icon} className="h-3.5 w-3.5" />
    </span>
  );

  const toggles = (className: string) => (
    <>
      {onTogglePin && <PinButton active={item.isPinned} onClick={(e) => onTogglePin(item.id, e)} className={className} />}
      {onToggleFavorite && (
        <FavoriteButton active={item.isFavorite} onClick={(e) => onToggleFavorite(item.id, e)} className={className} />
      )}
    </>
  );

  if (isFill) {
    return (
      <div
        onClick={() => onSelect(item)}
        data-item-card
        style={cardStyle}
        className={`${BASE_CARD_INTERACTION_CLASSES} relative ${GRID_CARD_HEIGHT} overflow-hidden bg-zinc-900/40 border-zinc-800/80`}
      >
        <div className="absolute inset-0 bg-zinc-950/70">{thumbnail}</div>
        {description}

        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-linear-to-b from-black/70 via-black/30 to-transparent px-3 pt-3 pb-8">
          <div className="flex min-w-0 items-center gap-2">
            <span className={`${GLASS_PILL} flex shrink-0`}>{typeTile}</span>
            <h3 className="truncate text-sm font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" title={item.title}>
              {item.title}
            </h3>
          </div>
          {(onTogglePin || onToggleFavorite) && (
            <div className={`${GLASS_PILL} flex shrink-0 items-center`}>{toggles(CARD_ACTION_ON_IMAGE)}</div>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 px-3 pb-3 text-[10px]">
          <CardTags tags={item.tags} chipClassName={CHIP_ON_IMAGE} />
          <div className={`${GLASS_PILL} flex shrink-0 items-center pr-2`}>
            {quickActions}
            <CardDate iso={item.createdAt} className="ml-1 font-mono text-white/85" />
          </div>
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
      <div className="relative aspect-video overflow-hidden border-b border-zinc-800/60 bg-zinc-950/70">
        {thumbnail}
        {description}
        <div className={`${GLASS_PILL} absolute right-2 bottom-2 flex items-center`}>{quickActions}</div>
      </div>
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {typeTile}
          <h3 className="truncate text-sm font-semibold text-zinc-200 transition-colors group-hover:text-white" title={item.title}>
            {item.title}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <CardDate iso={item.createdAt} className="mr-1 font-mono text-[10px] text-zinc-500" />
          <div className={`flex items-center gap-0.5 ${CARD_ACTIONS_REVEAL}`}>{toggles(CARD_ACTION)}</div>
        </div>
      </div>
    </div>
  );
}
