'use client';

import React from 'react';
import { Collection } from '@/types/dashboard';
import CollectionCard from './CollectionCard';

interface CollectionGridProps {
  collections: Collection[];
  activeCollectionId?: string;
  onCollectionSelect: (id: string) => void;
  onToggleFavorite: (id: string, e: React.MouseEvent) => void;
}

export default function CollectionGrid({
  collections,
  activeCollectionId,
  onCollectionSelect,
  onToggleFavorite,
}: CollectionGridProps) {
  if (collections.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
          Collections ({collections.length})
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {collections.map((col) => (
          <CollectionCard
            key={col.id}
            collection={col}
            variant="grid"
            isSelected={activeCollectionId === col.id}
            onSelect={onCollectionSelect}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    </div>
  );
}
