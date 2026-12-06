'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ItemSummary } from '@/types/dashboard';
import { useDashboardContext } from '@/context/DashboardContext';
import { copyTextWhenReady } from '@/lib/clipboard';
import { DynamicIcon } from './DynamicIcon';
import { Star, Pin, Copy, Check, ExternalLink, FileText, ImageIcon, Loader2 } from 'lucide-react';

export interface ItemCardProps {
  item: ItemSummary;
  variant?: 'grid' | 'dashboard' | 'compact';
  highlightAction?: 'pinned' | 'favorite';
  onSelect: (item: ItemSummary) => void;
  onToggleFavorite?: (id: string, e: React.MouseEvent) => void;
  onTogglePin?: (id: string, e: React.MouseEvent) => void;
}

const formatBytes = (bytes?: number) => {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

export const BASE_CARD_INTERACTION_CLASSES =
  'group border border-l-[3.5px] rounded-r-xl rounded-l-md cursor-pointer hover:border-[color-mix(in_srgb,var(--card-color)_40%,rgba(63,63,70,0.8))] hover:shadow-[0_8px_28px_-6px_color-mix(in_srgb,var(--card-color)_25%,transparent),inset_0_0_25px_-12px_color-mix(in_srgb,var(--card-color)_20%,transparent)] transition-all duration-300';

export default function ItemCard({
  item,
  variant = 'grid',
  highlightAction,
  onSelect,
  onToggleFavorite,
  onTogglePin,
}: ItemCardProps) {
  const { loadItemDetail } = useDashboardContext();
  const [isCopied, setIsCopied] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const typeColor = item.itemType.color;
  const cardStyle = {
    borderLeftColor: typeColor,
    '--card-color': typeColor,
  } as React.CSSProperties;

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [isCopied]);

  // Lists only carry a preview, so TEXT content is fetched (or read from the detail cache) on click
  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCopying) return;

    const text: Promise<string> =
      item.contentType === 'URL'
        ? Promise.resolve(item.url ?? '')
        : loadItemDetail(item.id).then((detail) => detail.content ?? '');

    setIsCopying(true);
    try {
      await copyTextWhenReady(
        text.then((t) => {
          if (!t) throw new Error('Nothing to copy');
          return t;
        })
      );
      setIsCopied(true);
      toast.success('Copied to clipboard');
    } catch (err) {
      toast.error(err instanceof Error && err.message === 'Nothing to copy' ? 'Nothing to copy' : 'Could not copy to clipboard');
    } finally {
      setIsCopying(false);
    }
  };

  const formattedDate = new Date(item.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  if (variant === 'compact') {
    return (
      <div
        onClick={() => onSelect(item)}
        data-item-card
        style={cardStyle}
        className={`${BASE_CARD_INTERACTION_CLASSES} bg-zinc-900/25 border-zinc-800/60 hover:bg-[color-mix(in_srgb,var(--card-color)_8%,rgba(24,24,27,0.5))] p-3.5 flex items-center justify-between gap-4`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className="p-1.5 rounded-lg shrink-0 flex items-center justify-center border border-zinc-800 bg-zinc-900/60"
            style={{ color: typeColor }}
          >
            <DynamicIcon name={item.itemType.icon} className="h-4 w-4" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <h3 className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors truncate">
              {item.title}
            </h3>
            {item.description && (
              <p className="text-[10px] text-zinc-500 truncate max-w-[350px] sm:max-w-[450px]">
                {item.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 text-[10px] text-zinc-500 font-mono">
          <span>{formattedDate}</span>
        </div>
      </div>
    );
  }

  if (variant === 'dashboard') {
    const isPinnedMode = highlightAction === 'pinned';
    const handleToggle = (e: React.MouseEvent) => {
      if (isPinnedMode) {
        onTogglePin?.(item.id, e);
      } else {
        onToggleFavorite?.(item.id, e);
      }
    };

    return (
      <>
        {/* Laptop/Desktop Layout: Grid Card */}
        <div
          onClick={() => onSelect(item)}
        data-item-card
          style={cardStyle}
          className={`hidden lg:flex ${BASE_CARD_INTERACTION_CLASSES} bg-zinc-900/40 border-zinc-800/80 hover:bg-[color-mix(in_srgb,var(--card-color)_8%,rgba(24,24,27,0.65))] p-4 flex-col justify-between min-h-[140px]`}
        >
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="p-1 rounded-md flex items-center justify-center shrink-0 text-(--card-color) bg-[color-mix(in_srgb,var(--card-color)_8%,transparent)]"
                  title={item.itemType.name}
                >
                  <DynamicIcon name={item.itemType.icon} className="h-3.5 w-3.5" />
                </span>
                <h3 className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors truncate">
                  {item.title}
                </h3>
              </div>
              <span className="text-zinc-500 opacity-40 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={handleToggle}
                  className={`p-0.5 hover:bg-zinc-800 rounded transition-colors cursor-pointer ${
                    isPinnedMode ? 'text-blue-400' : 'text-amber-400'
                  }`}
                >
                  {isPinnedMode ? (
                    <Pin className="h-3 w-3 fill-blue-500/20" />
                  ) : (
                    <Star className="h-3 w-3 fill-amber-500/20" />
                  )}
                </button>
              </span>
            </div>
            {item.description && (
              <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                {item.description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between mt-3 pt-2 border-t border-zinc-800/10 text-[9px] text-zinc-500 font-mono">
            <span>#{item.tags[0]?.name || 'stash'}</span>
            <span>{formattedDate}</span>
          </div>
        </div>

        {/* Mobile/Tablet Layout: Compact list-style card */}
        <div
          onClick={() => onSelect(item)}
        data-item-card
          style={cardStyle}
          className={`flex lg:hidden ${BASE_CARD_INTERACTION_CLASSES} bg-zinc-900/25 border-zinc-800/60 hover:bg-[color-mix(in_srgb,var(--card-color)_8%,rgba(24,24,27,0.5))] p-3.5 items-center justify-between gap-4`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="p-1.5 rounded-lg shrink-0 flex items-center justify-center border border-zinc-800 bg-zinc-900/60"
              style={{ color: typeColor }}
            >
              <DynamicIcon name={item.itemType.icon} className="h-4 w-4" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <h3 className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors truncate">
                {item.title}
              </h3>
              {item.description && (
                <p className="text-[10px] text-zinc-500 truncate max-w-[200px] sm:max-w-[400px]">
                  {item.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 text-[10px] text-zinc-500 font-mono">
            <button
              onClick={handleToggle}
              className={`p-1 hover:bg-zinc-800/80 rounded transition-colors cursor-pointer shrink-0 ${
                isPinnedMode ? 'text-blue-400' : 'text-amber-400'
              }`}
            >
              {isPinnedMode ? (
                <Pin className="h-3.5 w-3.5 fill-blue-500/20" />
              ) : (
                <Star className="h-3.5 w-3.5 fill-amber-500/20" />
              )}
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <div
      onClick={() => onSelect(item)}
        data-item-card
      style={cardStyle}
      className={`${BASE_CARD_INTERACTION_CLASSES} bg-zinc-900/40 border-zinc-800/80 hover:bg-[color-mix(in_srgb,var(--card-color)_8%,rgba(24,24,27,0.65))] p-4 flex flex-col justify-between h-[210px]`}
    >
      {/* Header Info */}
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="p-1.5 rounded-md flex items-center justify-center shrink-0 text-(--card-color) bg-[color-mix(in_srgb,var(--card-color)_8%,transparent)]"
            >
              <DynamicIcon name={item.itemType.icon} className="h-3.5 w-3.5" />
            </span>
            <h3 className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors truncate">
              {item.title}
            </h3>
          </div>

          <div className="flex items-center gap-0.5 shrink-0 opacity-40 group-hover:opacity-100 transition-opacity">
            {onTogglePin && (
              <button
                onClick={(e) => onTogglePin(item.id, e)}
                className={`p-1.5 rounded-md hover:bg-zinc-800 transition-colors ${
                  item.isPinned ? 'text-blue-500' : 'text-zinc-500'
                }`}
              >
                <Pin className={`h-3.5 w-3.5 ${item.isPinned ? 'fill-blue-500/20' : ''}`} />
              </button>
            )}
            {onToggleFavorite && (
              <button
                onClick={(e) => onToggleFavorite(item.id, e)}
                className={`p-1.5 rounded-md hover:bg-zinc-800 transition-colors ${
                  item.isFavorite ? 'text-yellow-500' : 'text-zinc-500'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${item.isFavorite ? 'fill-yellow-500/20' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Description */}
        {item.description && (
          <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        )}

        {/* Content Preview */}
        <div className="mt-2 text-xs font-mono rounded-lg overflow-hidden border border-zinc-800/40 bg-zinc-950/40 p-2.5 max-h-[70px] overflow-y-hidden text-zinc-300">
          {item.contentType === 'TEXT' && item.contentPreview && (
            <pre className="truncate">{item.contentPreview}</pre>
          )}
          {item.contentType === 'URL' && item.url && (
            <div className="flex items-center gap-1.5 text-emerald-400 truncate">
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span className="underline truncate">{item.url}</span>
            </div>
          )}
          {item.contentType === 'FILE' && (
            <div className="flex items-center justify-between text-zinc-400">
              <div className="flex items-center gap-2 truncate">
                {item.itemType.name === 'image' ? (
                  <ImageIcon className="h-3.5 w-3.5 text-pink-400 shrink-0" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                )}
                <span className="truncate">{item.fileName}</span>
              </div>
              <span className="text-[10px] text-zinc-500 shrink-0">
                {formatBytes(item.fileSize)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Card Footer tags and date */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-zinc-800/20 text-[10px] text-zinc-500">
        <div className="flex items-center gap-1 min-w-0 overflow-hidden max-w-[70%]">
          {item.tags.slice(0, 2).map((tag) => (
            <span
              key={tag.id}
              title={`#${tag.name}`}
              className="min-w-0 truncate px-1.5 py-0.5 rounded-sm bg-zinc-800 text-zinc-400 font-mono tracking-wide"
            >
              #{tag.name}
            </span>
          ))}
          {item.tags.length > 2 && (
            <span className="shrink-0 px-1.5 py-0.5 rounded-sm bg-zinc-800/60 text-zinc-500 font-mono">
              +{item.tags.length - 2}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {(item.contentType === 'TEXT' || item.contentType === 'URL') && (
            <button
              onClick={handleCopy}
              disabled={isCopying}
              aria-busy={isCopying}
              aria-label={isCopied ? 'Copied' : 'Copy to clipboard'}
              className={`p-1.5 rounded-md hover:bg-zinc-800 hover:text-zinc-200 transition-colors shrink-0 ${
                isCopied ? 'text-green-500' : 'text-zinc-500'
              }`}
              title={isCopied ? 'Copied!' : 'Copy to clipboard'}
            >
              {isCopying ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isCopied ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <span className="text-zinc-600 font-mono shrink-0 select-none">
            {formattedDate}
          </span>
        </div>
      </div>
    </div>
  );
}

