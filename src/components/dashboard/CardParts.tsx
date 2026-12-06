'use client';

import React from 'react';
import { Pin, Star } from 'lucide-react';
import type { Tag } from '@/types/dashboard';
import { getTagColor } from '@/lib/tag-colors';
import { formatDateTime, formatMonthDay, formatRecentTime, formatShortDate } from '@/lib/date';
import { useNow } from '@/hooks/use-now';
import { CHIP, chipStyle } from './item-drawer/item-styles';

// Pieces shared by ItemCard, ImageCard and FileRow, so actions, tags and dates look and behave
// the same on every card. Anatomy: header = type tile + title left, Pin + Favorite right;
// footer = tags left, quick actions right, date last.

// Card actions are dimmed until the card is hovered or focused; never fully hidden, so touch users see them
export const CARD_ACTIONS_REVEAL = 'opacity-60 transition-opacity group-hover:opacity-100 focus-within:opacity-100';

// One 32px icon button for every card action (copy, open, preview, download, info, pin, favorite)
export const CARD_ACTION =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--card-color)_50%,transparent)]';

// The same button drawn over an image, inside a GLASS_PILL
export const CARD_ACTION_ON_IMAGE =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-white/85 transition-colors hover:bg-white/15 hover:text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white/60';

// Frosted pill that keeps controls readable on any image (bright, warm or dark)
export const GLASS_PILL = 'rounded-lg bg-black/45 ring-1 ring-white/10 backdrop-blur-sm';


interface ToggleButtonProps {
  active: boolean;
  onClick: (e: React.MouseEvent) => void;
  iconClassName?: string;
  className?: string;
}

// Active pin / favorite colors use `!` so they win over the button's own text color
export function PinButton({ active, onClick, iconClassName = 'h-3.5 w-3.5', className = CARD_ACTION }: ToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={active ? 'Unpin item' : 'Pin item'}
      aria-pressed={active}
      title={active ? 'Unpin' : 'Pin'}
      className={`${className} ${active ? 'text-blue-500!' : ''}`}
    >
      <Pin className={`${iconClassName} ${active ? 'fill-blue-500/20' : ''}`} aria-hidden="true" />
    </button>
  );
}

export function FavoriteButton({ active, onClick, iconClassName = 'h-3.5 w-3.5', className = CARD_ACTION }: ToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={active ? 'Remove from favorites' : 'Add to favorites'}
      aria-pressed={active}
      title={active ? 'Unfavorite' : 'Favorite'}
      className={`${className} ${active ? 'text-yellow-500!' : ''}`}
    >
      <Star className={`${iconClassName} ${active ? 'fill-yellow-500/20' : ''}`} aria-hidden="true" />
    </button>
  );
}

interface CardTagsProps {
  tags: Tag[];
  max?: number;
  className?: string;
  /** Extra chip classes, e.g. a darker backing when the chips sit on an image */
  chipClassName?: string;
}

// The first tags as small chips in their stable tag color, then "+N". Always renders its slot,
// so the actions after it stay on the right when an item has no tags.
export function CardTags({ tags, max = 2, className = '', chipClassName = '' }: CardTagsProps) {
  return (
    <div className={`flex min-w-0 flex-1 items-center gap-1 overflow-hidden ${className}`}>
      {tags.slice(0, max).map((tag) => (
        <span
          key={tag.id}
          title={`#${tag.name}`}
          style={chipStyle(getTagColor(tag.name))}
          className={`${CHIP} min-w-0 truncate rounded-sm px-1.5 py-0.5 font-mono tracking-wide ${chipClassName}`}
        >
          #{tag.name}
        </span>
      ))}
      {tags.length > max && (
        <span className={`shrink-0 rounded-sm bg-zinc-800/60 px-1.5 py-0.5 font-mono text-zinc-400 ${chipClassName}`}>
          +{tags.length - max}
        </span>
      )}
    </div>
  );
}

interface CardDateProps {
  iso: string;
  /** Format for dates older than a week: "Dec 6" (cards) or "Dec 6, 2026" (file rows) */
  olderFormat?: 'monthDay' | 'short';
  className?: string;
}

// "12 minutes ago" for the last week, the absolute date otherwise; the exact date and time on hover.
// Relative text and tooltip only appear after hydration, so the server render always matches.
export function CardDate({ iso, olderFormat = 'monthDay', className = '' }: CardDateProps) {
  const now = useNow();
  const recent = now ? formatRecentTime(iso, new Date(now)) : null;
  const text = recent ?? (olderFormat === 'short' ? formatShortDate(iso) : formatMonthDay(iso));

  return (
    <time dateTime={iso} title={now ? formatDateTime(iso) : undefined} className={`shrink-0 select-none ${className}`}>
      {text}
    </time>
  );
}
