'use client';

import React from 'react';
import { Collection } from '@/types/dashboard';
import { Star, FolderOpen, ArrowRight } from 'lucide-react';
import { DynamicIcon } from './DynamicIcon';
import { getCollectionThemeColor } from '@/lib/utils';

export interface CollectionCardProps {
  collection: Collection;
  variant?: 'grid' | 'compact';
  isSelected?: boolean;
  onSelect: (id: string) => void;
  onToggleFavorite?: (id: string, e: React.MouseEvent) => void;
}

const BASE_COLLECTION_HOVER_CLASSES =
  'group relative cursor-pointer hover:border-[color-mix(in_srgb,var(--card-color)_40%,rgba(63,63,70,0.8))] hover:shadow-[0_8px_28px_-6px_color-mix(in_srgb,var(--card-color)_25%,transparent),inset_0_0_25px_-12px_color-mix(in_srgb,var(--card-color)_20%,transparent)] transition-all duration-300 overflow-hidden';

export default function CollectionCard({
  collection,
  variant = 'grid',
  isSelected = false,
  onSelect,
  onToggleFavorite,
}: CollectionCardProps) {
  const themeColor = getCollectionThemeColor(collection);
  const distinctItemTypes = Array.from(
    new Map(collection.items.map((item) => [item.itemType.id, item.itemType])).values()
  );

  const renderTypeIcons = () => (
    <div className="flex items-center gap-1">
      {distinctItemTypes.map((itemType) => (
        <div
          key={itemType.id}
          className="p-1 rounded-sm"
          style={{ color: itemType.color }}
          title={itemType.name}
        >
          <DynamicIcon name={itemType.icon} className="h-3 w-3" />
        </div>
      ))}
    </div>
  );

  if (variant === 'compact') {
    return (
      <div
        onClick={() => onSelect(collection.id)}
        style={{ '--card-color': themeColor } as React.CSSProperties}
        className={`${BASE_COLLECTION_HOVER_CLASSES} bg-zinc-900/35 border border-zinc-800/70 rounded-xl p-4 hover:bg-[color-mix(in_srgb,var(--card-color)_8%,rgba(24,24,27,0.6))]`}
      >
        <div className="absolute top-0 right-0 w-1.5 h-full" style={{ backgroundColor: themeColor }} />
        <div className="flex items-start justify-between gap-3 mb-1">
          <h3 className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors truncate">
            {collection.name}
          </h3>
          <div className="flex items-center gap-2 shrink-0">
            {renderTypeIcons()}
            <span className="text-[9px] font-mono px-1.5 py-0.5 bg-zinc-800 text-zinc-400 border border-zinc-700/20 rounded shrink-0">
              {collection.itemCount} {collection.itemCount === 1 ? 'item' : 'items'}
            </span>
          </div>
        </div>
        {collection.description && (
          <p className="text-[10px] text-zinc-500 line-clamp-2 leading-relaxed">
            {collection.description}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={() => onSelect(collection.id)}
      style={{
        '--card-color': themeColor,
        ...(isSelected ? { borderColor: themeColor } : {}),
      } as React.CSSProperties}
      className={`${BASE_COLLECTION_HOVER_CLASSES} p-5 rounded-2xl border border-zinc-800/60 bg-[color-mix(in_srgb,var(--card-color)_4%,transparent)] hover:scale-[1.01] hover:bg-[color-mix(in_srgb,var(--card-color)_10%,rgba(24,24,27,0.6))] flex flex-col justify-between`}
    >
      {/* Dynamic Glow Effect */}
      <div
        className="absolute -top-12 -right-12 w-24 h-24 rounded-full opacity-10 blur-xl group-hover:opacity-25 group-hover:scale-150 transition-all duration-500"
        style={{ backgroundColor: themeColor }}
      />

      <div className="space-y-3 relative">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div
            className="p-2.5 rounded-xl flex items-center justify-center transition-all group-hover:scale-105 text-(--card-color) bg-[color-mix(in_srgb,var(--card-color)_8%,transparent)]"
          >
            <FolderOpen className="h-5 w-5" />
          </div>

          {onToggleFavorite && (
            <button
              onClick={(e) => onToggleFavorite(collection.id, e)}
              className="text-zinc-600 hover:text-yellow-500 p-1.5 hover:bg-zinc-800/40 rounded-lg transition-colors"
            >
              <Star
                className={`h-4.5 w-4.5 transition-all ${
                  collection.isFavorite ? 'text-yellow-500 fill-yellow-500/20' : 'text-zinc-600'
                }`}
              />
            </button>
          )}
        </div>

        {/* Info */}
        <div>
          <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-white transition-colors truncate">
            {collection.name}
          </h3>
          {collection.description && (
            <p className="text-xs text-zinc-400 line-clamp-2 mt-1 leading-relaxed">
              {collection.description}
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="mt-5 pt-4 border-t border-zinc-800/20 flex items-center justify-between text-[11px] text-zinc-500 relative">
        <span className="font-semibold text-zinc-400 group-hover:text-zinc-300 transition-colors">
          {collection.itemCount} {collection.itemCount === 1 ? 'item' : 'items'}
        </span>

        {/* Visual indicator of types inside this collection */}
        <div className="flex items-center gap-1.5">
          {renderTypeIcons()}
          <ArrowRight className="h-3.5 w-3.5 text-zinc-600 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>
    </div>
  );
}

