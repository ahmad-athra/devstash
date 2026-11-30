'use client';

import React from 'react';
import { ItemSummary } from '@/types/dashboard';
import { DynamicIcon } from './DynamicIcon';
import ItemCard from './ItemCard';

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

  return (
    <div className="space-y-4">
      <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
        Items ({items.length})
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <ItemCard
            key={item.id}
            item={item}
            variant="grid"
            onSelect={onItemSelect}
            onToggleFavorite={onToggleFavorite}
            onTogglePin={onTogglePin}
          />
        ))}
      </div>
    </div>
  );
}
