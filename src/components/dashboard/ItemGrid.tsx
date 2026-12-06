'use client';

import React from 'react';
import { ItemSummary } from '@/types/dashboard';
import { DynamicIcon } from './DynamicIcon';
import ItemCard from './ItemCard';
import ImageCard from './ImageCard';
import FileRow, { FILE_ROW_COLUMNS } from './FileRow';

const isImageItem = (item: ItemSummary) => item.itemType.name.toLowerCase() === 'image';
const isFileItem = (item: ItemSummary) => item.itemType.name.toLowerCase() === 'file';

interface ItemGridProps {
  items: ItemSummary[];
  onItemSelect: (item: ItemSummary) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
  onTogglePin: (id: string, e: React.MouseEvent) => void;
}

export default function ItemGrid({
  items,
  onItemSelect,
  onToggleFavorite,
  onTogglePin,
}: ItemGridProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center border border-zinc-800/40 rounded-2xl bg-zinc-900/10 px-4">
        <div className="p-4 bg-zinc-900/60 rounded-full text-zinc-500 mb-4 border border-zinc-800/40">
          <DynamicIcon name="FileQuestion" className="h-8 w-8" />
        </div>
        <h3 className="text-sm font-semibold text-zinc-200">No items found</h3>
        <p className="text-xs text-zinc-500 max-w-[280px] mt-1.5 leading-relaxed">
          Create a new item or modify your search filters to find what you are looking for.
        </p>
      </div>
    );
  }

  // File-only lists (e.g. /items/files) are a single-column list, like a file manager
  if (items.every(isFileItem)) {
    return (
      <div className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
          Files ({items.length})
        </h2>

        <div className="overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/30">
          <div
            aria-hidden="true"
            className={`hidden border-b border-zinc-800/80 bg-zinc-950/40 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 ${FILE_ROW_COLUMNS}`}
          >
            <span className="pl-12">Name</span>
            <span>Size</span>
            <span>Uploaded</span>
            <span />
          </div>
          <ul className="divide-y divide-zinc-800/60">
            {items.map((item) => (
              <FileRow key={item.id} item={item} onSelect={onItemSelect} />
            ))}
          </ul>
        </div>
      </div>
    );
  }

  // Image-only lists (e.g. /items/images) are a gallery: 3 columns from lg, 2 from sm
  const isGallery = items.every(isImageItem);

  return (
    <div className="space-y-4">
      <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
        Items ({items.length})
      </h2>

      <div
        className={`grid gap-4 grid-cols-1 lg:grid-cols-3 ${isGallery ? 'sm:grid-cols-2' : 'md:grid-cols-2'}`}
      >
        {items.map((item) =>
          isImageItem(item) ? (
            <ImageCard
              key={item.id}
              item={item}
              onSelect={onItemSelect}
              onToggleFavorite={onToggleFavorite}
              onTogglePin={onTogglePin}
              layout={isGallery ? 'gallery' : 'fill'}
            />
          ) : (
            <ItemCard
              key={item.id}
              item={item}
              variant="grid"
              onSelect={onItemSelect}
              onToggleFavorite={onToggleFavorite}
              onTogglePin={onTogglePin}
            />
          )
        )}
      </div>
    </div>
  );
}
