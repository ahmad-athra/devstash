'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Save, AlertCircle } from 'lucide-react';
import { Item } from '@/types/dashboard';
import { useDashboardContext } from '@/context/DashboardContext';
import { useItemDetail } from '@/hooks/use-item-detail';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';
import { isLocalItemId } from '@/lib/item-ids';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import ItemDrawerHeader from './item-drawer/ItemDrawerHeader';
import ItemDetailView from './item-drawer/ItemDetailView';
import ItemDetailSkeleton from './item-drawer/ItemDetailSkeleton';
import ItemForm, { FALLBACK_ITEM_TYPE } from './item-drawer/ItemForm';
import ItemMetaFooter from './item-drawer/ItemMetaFooter';

interface ItemDrawerProps {
  isOpen: boolean;
  item: Item | null; // null if creating a new item
  onClose: () => void;
  onSave: (item: Item, onSuccess?: () => void) => void;
  onDelete?: (id: string, onSuccess?: () => void) => void;
  proMode: boolean;
}

const FORM_ID = 'item-drawer-form';

// Items created in this session only exist in client state, so there is nothing to fetch
const isPersistedItem = (item: Item | null): item is Item => item !== null && !isLocalItemId(item.id);

export default function ItemDrawer({ isOpen, item, onClose, onSave, onDelete, proMode }: ItemDrawerProps) {
  const { items, itemTypes, confirmDialog, handleToggleItemFavorite, handleToggleItemPin } = useDashboardContext();
  const typeMap = useMemo(() => new Map(itemTypes.map((t) => [t.name.toLowerCase(), t])), [itemTypes]);

  // Focus the panel itself on open (not the first icon button, which would show a focus ring)
  const contentRef = useRef<HTMLDivElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTypeKey, setFormTypeKey] = useState<string | null>(null);
  const [draftFlags, setDraftFlags] = useState({ isFavorite: false, isPinned: false });

  const detail = useItemDetail(isOpen && isPersistedItem(item) ? item.id : null);
  useLockBodyScroll(isOpen);

  const isNew = item === null;
  const isEditing = isNew || editingId === item.id;

  // Card data from context reflects local changes (favorite/pin toggles, edits);
  // the fetched detail wins only when it is at least as recent.
  const liveItem = item ? items.find((i) => i.id === item.id) ?? item : null;
  const viewItem = useMemo<Item | null>(() => {
    if (!liveItem) return null;
    const fetched = detail.item;
    const base = fetched && fetched.updatedAt >= liveItem.updatedAt ? fetched : liveItem;
    return { ...base, isFavorite: liveItem.isFavorite, isPinned: liveItem.isPinned };
  }, [liveItem, detail.item]);

  const isFavorite = viewItem ? viewItem.isFavorite : draftFlags.isFavorite;
  const isPinned = viewItem ? viewItem.isPinned : draftFlags.isPinned;

  const headerType =
    (isEditing && formTypeKey && typeMap.get(formTypeKey)) ||
    viewItem?.itemType ||
    typeMap.get('snippet') ||
    FALLBACK_ITEM_TYPE;
  const headerTitle = viewItem?.title ?? 'New DevStash Item';

  const resetDrawerState = () => {
    setEditingId(null);
    setFormTypeKey(null);
    setDraftFlags({ isFavorite: false, isPinned: false });
  };

  const handleClose = () => {
    // The confirmation modal sits on top of the drawer; let it handle Escape / clicks itself
    if (confirmDialog) return;
    resetDrawerState();
    onClose();
  };

  const handleToggleEdit = () => {
    if (!item) return;
    setFormTypeKey(null);
    setEditingId(isEditing ? null : item.id);
  };

  const handleToggleFavorite = (e: React.MouseEvent) => {
    if (item) handleToggleItemFavorite(item.id, e);
    else setDraftFlags((f) => ({ ...f, isFavorite: !f.isFavorite }));
  };

  const handleTogglePin = (e: React.MouseEvent) => {
    if (item) handleToggleItemPin(item.id, e);
    else setDraftFlags((f) => ({ ...f, isPinned: !f.isPinned }));
  };

  const handleDelete = () => {
    if (item && onDelete) onDelete(item.id, handleClose);
  };

  const handleSubmit = (saved: Item) => {
    onSave(saved, () => {
      if (isNew) {
        handleClose();
      } else {
        setEditingId(null);
        setFormTypeKey(null);
      }
    });
  };

  const handleCancel = () => {
    if (isNew) handleClose();
    else handleToggleEdit();
  };

  const renderBody = () => {
    if (isEditing) {
      return (
        <ItemForm
          key={viewItem ? `edit-${viewItem.id}` : 'new'}
          formId={FORM_ID}
          item={viewItem}
          isFavorite={isFavorite}
          isPinned={isPinned}
          proMode={proMode}
          onSubmit={handleSubmit}
          onTypeChange={setFormTypeKey}
        />
      );
    }
    if (detail.isLoading || !viewItem) return <ItemDetailSkeleton />;
    return (
      <>
        {detail.error && (
          <p className="flex items-center gap-2 mb-4 text-xs text-amber-400/90 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3 py-2">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            Couldn&apos;t load the latest details. Showing saved card data.
          </p>
        )}
        <ItemDetailView item={viewItem} proMode={proMode} />
      </>
    );
  };

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      // Non-modal so the app's ConfirmationModal (favorite / pin / delete) stays clickable on top
      modal={false}
      disablePointerDismissal
    >
      <SheetContent
        ref={contentRef}
        initialFocus={contentRef}
        side="right"
        showCloseButton={false}
        overlayProps={{ onClick: handleClose }}
        className="bg-[#0f0f12] border-zinc-800 text-zinc-200"
      >
        <ItemDrawerHeader
          itemType={headerType}
          title={headerTitle}
          isFavorite={isFavorite}
          isPinned={isPinned}
          isEditing={isEditing && !isNew}
          canEditOrDelete={!isNew}
          onToggleFavorite={handleToggleFavorite}
          onTogglePin={handleTogglePin}
          onToggleEdit={handleToggleEdit}
          onDelete={handleDelete}
          onClose={handleClose}
        />

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">{renderBody()}</div>

        {!isEditing && viewItem && !detail.isLoading && (
          <ItemMetaFooter createdAt={viewItem.createdAt} updatedAt={viewItem.updatedAt} />
        )}

        {isEditing && (
          <div className="px-4 sm:px-5 py-4 border-t border-zinc-800/80 bg-zinc-950/20 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl text-xs font-semibold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              form={FORM_ID}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-blue-500/10 hover:shadow-blue-500/20 active:scale-[0.98]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isNew ? 'Create Item' : 'Save Changes'}</span>
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
