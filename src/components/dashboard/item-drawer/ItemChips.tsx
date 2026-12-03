'use client';

import React from 'react';
import { Folder } from 'lucide-react';
import { useDashboardContext } from '@/context/DashboardContext';
import { getCollectionThemeColor } from '@/lib/utils';
import { getTagColor } from '@/lib/tag-colors';
import { CHIP, chipStyle, NEUTRAL_COLOR } from './item-styles';

export function TagChip({ name }: { name: string }) {
  return (
    <span style={chipStyle(getTagColor(name))} className={`${CHIP} px-2.5 py-1 rounded-md font-mono text-xs`}>
      #{name}
    </span>
  );
}

// Collection chips in each collection's dominant type color
export function CollectionChips({ collections }: { collections: { id: string; name: string }[] }) {
  const { collections: allCollections } = useDashboardContext();

  const collectionColor = (id: string) => {
    const col = allCollections.find((c) => c.id === id);
    return col ? getCollectionThemeColor(col) : NEUTRAL_COLOR;
  };

  return (
    <div className="flex flex-wrap gap-2">
      {collections.map((c) => (
        <span
          key={c.id}
          style={chipStyle(collectionColor(c.id))}
          className={`${CHIP} flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium`}
        >
          <Folder className="h-3.5 w-3.5 fill-[color-mix(in_srgb,var(--chip-color)_25%,transparent)]" aria-hidden="true" />
          <span className="text-zinc-200">{c.name}</span>
        </span>
      ))}
    </div>
  );
}
