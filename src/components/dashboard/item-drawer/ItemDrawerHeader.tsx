'use client';

import React from 'react';
import { Star, Pin, Pencil, Trash2, X, Check, Loader2 } from 'lucide-react';
import { ItemType } from '@/types/dashboard';
import { SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { DynamicIcon } from '../DynamicIcon';

interface ItemDrawerHeaderProps {
  itemType: ItemType;
  title: string;
  isFavorite: boolean;
  isPinned: boolean;
  /** Inline edit mode: Save / Cancel replace the item actions */
  isEditing: boolean;
  /** Edit and Delete only apply to items that already exist */
  canEditOrDelete: boolean;
  /** Edit needs the full item; false while it is still loading */
  canEdit: boolean;
  onToggleFavorite: (e: React.MouseEvent) => void;
  onTogglePin: (e: React.MouseEvent) => void;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
  /** Edit mode: Save submits this form */
  editFormId?: string;
  canSave?: boolean;
  isSaving?: boolean;
  onCancelEdit?: () => void;
}

const ICON_BUTTON_CLASSES =
  'inline-flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-600';

export default function ItemDrawerHeader({
  itemType,
  title,
  isFavorite,
  isPinned,
  isEditing,
  canEditOrDelete,
  canEdit,
  onToggleFavorite,
  onTogglePin,
  onEdit,
  onDelete,
  onClose,
  editFormId,
  canSave = false,
  isSaving = false,
  onCancelEdit,
}: ItemDrawerHeaderProps) {
  const typeStyle = { '--type-color': itemType.color } as React.CSSProperties;

  return (
    <div
      style={typeStyle}
      className="flex items-center gap-2 sm:gap-3 px-4 sm:px-5 py-4 border-b border-zinc-800/80 bg-zinc-950/20"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg text-(--type-color) bg-[color-mix(in_srgb,var(--type-color)_12%,transparent)]">
        <DynamicIcon name={itemType.icon} className="h-4.5 w-4.5" />
      </span>

      <div className="min-w-0 flex-1">
        <span className="block text-[10px] uppercase font-bold tracking-wider font-mono opacity-70 text-(--type-color)">
          {itemType.name}
        </span>
        <SheetTitle className="text-sm font-semibold text-zinc-100 truncate" title={title}>
          {title}
        </SheetTitle>
        <SheetDescription className="sr-only">Item details and actions</SheetDescription>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        {isEditing ? (
          <>
            {/* Keyed so React doesn't reuse the star / pin buttons and fade their colors over */}
            <button
              key="cancel-edit"
              type="button"
              onClick={onCancelEdit}
              disabled={isSaving}
              title="Discard changes"
              className="inline-flex h-8 sm:h-9 shrink-0 items-center rounded-lg px-2.5 sm:px-3 text-xs font-semibold text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-600"
            >
              Cancel
            </button>
            <button
              key="save-edit"
              type="submit"
              form={editFormId}
              disabled={!canSave || isSaving}
              title={canSave ? 'Save changes' : 'Title is required'}
              className="inline-flex h-8 sm:h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 sm:px-3 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{isSaving ? 'Saving' : 'Save'}</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              aria-pressed={isFavorite}
              title={isFavorite ? 'Unfavorite' : 'Favorite'}
              className={`${ICON_BUTTON_CLASSES} hover:bg-zinc-900 ${isFavorite ? 'text-yellow-500' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <Star className={`h-4.5 w-4.5 ${isFavorite ? 'fill-yellow-500' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onTogglePin}
              aria-label={isPinned ? 'Unpin item' : 'Pin item'}
              aria-pressed={isPinned}
              title={isPinned ? 'Unpin' : 'Pin'}
              className={`${ICON_BUTTON_CLASSES} hover:bg-zinc-900 ${isPinned ? 'text-blue-500' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              <Pin className={`h-4.5 w-4.5 ${isPinned ? 'fill-blue-500/30' : ''}`} />
            </button>

            {canEditOrDelete && (
              <>
                <button
                  type="button"
                  onClick={onEdit}
                  disabled={!canEdit}
                  aria-label="Edit item"
                  title={canEdit ? 'Edit' : 'Loading item…'}
                  className={`${ICON_BUTTON_CLASSES} disabled:opacity-40 disabled:cursor-not-allowed text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900`}
                >
                  <Pencil className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onDelete}
                  aria-label="Delete item"
                  title="Delete"
                  className={`${ICON_BUTTON_CLASSES} text-zinc-500 hover:text-red-500 hover:bg-red-500/10`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </>
        )}

        <div className="w-px h-5 bg-zinc-800 mx-0.5 sm:mx-1" aria-hidden="true" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close drawer"
          title="Close"
          className={`${ICON_BUTTON_CLASSES} text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900`}
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>
    </div>
  );
}
