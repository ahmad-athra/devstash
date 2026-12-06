'use client';

import React from 'react';
import { Pin, Star } from 'lucide-react';
import type { Tag } from '@/types/dashboard';
import { getTagColor } from '@/lib/tag-colors';
import { CHIP, chipStyle } from './item-drawer/item-styles';

// Pieces shared by ItemCard and ImageCard, so pin / favorite and tags look and behave the same on every card

// Card actions are dimmed until the card is hovered or focused; never fully hidden, so touch users see them
export const CARD_ACTIONS_REVEAL = 'opacity-60 transition-opacity group-hover:opacity-100 focus-within:opacity-100';

export const PIN_ACTIVE = 'text-blue-500';
export const FAVORITE_ACTIVE = 'text-yellow-500';

const TOGGLE_BUTTON = 'rounded-md p-1.5 transition-colors hover:bg-zinc-800 cursor-pointer';

interface ToggleButtonProps {
  active: boolean;
  onClick: (e: React.MouseEvent) => void;
  iconClassName?: string;
  className?: string;
}

export function PinButton({ active, onClick, iconClassName = 'h-3.5 w-3.5', className = TOGGLE_BUTTON }: ToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={active ? 'Unpin item' : 'Pin item'}
      aria-pressed={active}
      title={active ? 'Unpin' : 'Pin'}
      className={`${className} ${active ? PIN_ACTIVE : 'text-zinc-500'}`}
    >
      <Pin className={`${iconClassName} ${active ? 'fill-blue-500/20' : ''}`} aria-hidden="true" />
    </button>
  );
}

export function FavoriteButton({ active, onClick, iconClassName = 'h-3.5 w-3.5', className = TOGGLE_BUTTON }: ToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={active ? 'Remove from favorites' : 'Add to favorites'}
      aria-pressed={active}
      title={active ? 'Unfavorite' : 'Favorite'}
      className={`${className} ${active ? FAVORITE_ACTIVE : 'text-zinc-500'}`}
    >
      <Star className={`${iconClassName} ${active ? 'fill-yellow-500/20' : ''}`} aria-hidden="true" />
    </button>
  );
}

interface CardTagsProps {
  tags: Tag[];
  max?: number;
  className?: string;
}

// The first tags as small chips in their stable tag color, then "+N"
export function CardTags({ tags, max = 2, className = '' }: CardTagsProps) {
  if (tags.length === 0) return null;

  return (
    <div className={`flex min-w-0 items-center gap-1 overflow-hidden ${className}`}>
      {tags.slice(0, max).map((tag) => (
        <span
          key={tag.id}
          title={`#${tag.name}`}
          style={chipStyle(getTagColor(tag.name))}
          className={`${CHIP} min-w-0 truncate rounded-sm px-1.5 py-0.5 font-mono tracking-wide`}
        >
          #{tag.name}
        </span>
      ))}
      {tags.length > max && (
        <span className="shrink-0 rounded-sm bg-zinc-800/60 px-1.5 py-0.5 font-mono text-zinc-400">
          +{tags.length - max}
        </span>
      )}
    </div>
  );
}
