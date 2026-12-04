'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { AlertCircle } from 'lucide-react';
import { Item, ItemSummary } from '@/types/dashboard';
import { deleteItem, updateItem, type ItemFieldErrors } from '@/actions/items';
import { useDashboardContext } from '@/context/DashboardContext';
import { useItemDetail } from '@/hooks/use-item-detail';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';
import { buildUpdatePayload, createItemDraft, type ItemDraft } from '@/lib/item-schema';
import { toItemSummary } from '@/lib/utils';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import ItemDrawerHeader from './item-drawer/ItemDrawerHeader';
import ItemDetailView from './item-drawer/ItemDetailView';
import ItemDetailSkeleton from './item-drawer/ItemDetailSkeleton';
import DeleteItemDialog from './item-drawer/DeleteItemDialog';
import ItemEditForm from './item-drawer/ItemEditForm';
import ItemMetaFooter from './item-drawer/ItemMetaFooter';

interface ItemDrawerProps {
  isOpen: boolean;
  item: ItemSummary | null; // card data of the opened item
  onClose: () => void;
  proMode: boolean;
}

const EDIT_FORM_ID = 'item-drawer-edit-form';

export default function ItemDrawer({ isOpen, item, onClose, proMode }: ItemDrawerProps) {
  const router = useRouter();
  const {
    items,
    setItems,
    itemDetails,
    cacheItemDetail,
    removeItem,
    confirmDialog,
    handleToggleItemFavorite,
    handleToggleItemPin,
  } = useDashboardContext();

  // Focus the panel itself on open (not the first icon button, which would show a focus ring)
  const contentRef = useRef<HTMLDivElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ItemDraft | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ItemFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Keep the newest copy in the cache: a fetch that started before a save must not overwrite it
  const handleDetailLoaded = useCallback(
    (fetched: Item) => {
      const current = itemDetails[fetched.id];
      if (!current || fetched.updatedAt >= current.updatedAt) cacheItemDetail(fetched);
    },
    [itemDetails, cacheItemDetail]
  );

  const detail = useItemDetail(isOpen && item ? item.id : null, handleDetailLoaded);
  useLockBodyScroll(isOpen);

  // Card data (lists) reflects favorite / pin toggles; full detail comes from the cache or the fetch
  const summary = item ? items.find((i) => i.id === item.id) ?? item : null;
  const fullItem = item ? itemDetails[item.id] ?? detail.item : null;
  const viewItem = useMemo<Item | null>(
    () => (fullItem && summary ? { ...fullItem, isFavorite: summary.isFavorite, isPinned: summary.isPinned } : null),
    [fullItem, summary]
  );

  // Inline edit of an existing item; it always starts from the full detail, never from card data
  const editDraft = item && editingId === item.id && viewItem ? draft : null;
  const isEditing = editDraft !== null;

  const loadFailed = !viewItem && item !== null && detail.error !== null;

  const exitEditMode = () => {
    setEditingId(null);
    setDraft(null);
    setFieldErrors({});
  };

  const handleClose = () => {
    // Confirmation dialogs sit on top of the drawer; let them handle Escape / clicks themselves
    if (confirmDialog || isDeleteDialogOpen) return;
    exitEditMode();
    onClose();
  };

  const handleEdit = () => {
    if (!item || !viewItem) return;
    setDraft(createItemDraft(viewItem));
    setFieldErrors({});
    setEditingId(item.id);
  };

  // The server copy replaces the cached detail and the card; favorite / pin stay as the list shows them
  const applySavedItem = (saved: Item) => {
    cacheItemDetail(saved);
    setItems((prev) =>
      prev.map((i) =>
        i.id === saved.id ? { ...toItemSummary(saved), isFavorite: i.isFavorite, isPinned: i.isPinned } : i
      )
    );
  };

  const handleSaveEdit = async () => {
    if (!item || !viewItem || !editDraft || isSaving || !editDraft.title.trim()) return;

    setIsSaving(true);
    try {
      const result = await updateItem(item.id, buildUpdatePayload(viewItem.itemType.name, editDraft, createItemDraft(viewItem)));
      if (!result.success) {
        setFieldErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }
      applySavedItem(result.data);
      exitEditMode();
      toast.success('Item saved');
      router.refresh();
    } catch {
      toast.error('Could not save the item. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleFavorite = (e: React.MouseEvent) => {
    if (item) handleToggleItemFavorite(item.id, e);
  };

  const handleTogglePin = (e: React.MouseEvent) => {
    if (item) handleToggleItemPin(item.id, e);
  };

  const finishDelete = (id: string, title: string) => {
    setIsDeleteDialogOpen(false);
    exitEditMode();
    onClose();
    removeItem(id);
    toast.success(`Deleted "${title}"`);
  };

  const handleConfirmDelete = async () => {
    if (!item || isDeleting) return;
    // The list copy has the latest title; `item` is the card the drawer was opened from (stale after an edit)
    const { id } = item;
    const title = summary?.title ?? item.title;

    setIsDeleting(true);
    try {
      const result = await deleteItem(id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      finishDelete(id, title);
      router.refresh();
    } catch {
      toast.error('Could not delete the item. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const renderBody = () => {
    if (editDraft && viewItem) {
      return (
        <ItemEditForm
          formId={EDIT_FORM_ID}
          typeName={viewItem.itemType.name}
          typeColor={viewItem.itemType.color}
          collections={viewItem.collections}
          draft={editDraft}
          errors={fieldErrors}
          onChange={setDraft}
          onSubmit={handleSaveEdit}
        />
      );
    }
    if (loadFailed) {
      return (
        <div role="alert" className="flex items-start gap-2.5 text-sm text-amber-300/90 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium">Couldn&apos;t load this item.</p>
            <p className="text-xs text-amber-300/70">{detail.error ?? 'Its details are not available.'} Close the drawer and try again.</p>
          </div>
        </div>
      );
    }
    if (!viewItem) return <ItemDetailSkeleton />;
    return <ItemDetailView item={viewItem} proMode={proMode} />;
  };

  return (
    <>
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
          // iOS liquid glass (globals.css): readable tinted page behind, frosted panel with a lit rim
          overlayProps={{ onClick: handleClose, className: 'liquid-glass-scrim' }}
          className="liquid-glass-panel text-zinc-200"
        >
          {summary && (
            <ItemDrawerHeader
              itemType={summary.itemType}
              title={summary.title}
              isFavorite={summary.isFavorite}
              isPinned={summary.isPinned}
              isEditing={isEditing}
              canEdit={viewItem !== null}
              onToggleFavorite={handleToggleFavorite}
              onTogglePin={handleTogglePin}
              onEdit={handleEdit}
              onDelete={() => setIsDeleteDialogOpen(true)}
              onClose={handleClose}
              editFormId={EDIT_FORM_ID}
              canSave={editDraft !== null && editDraft.title.trim() !== ''}
              isSaving={isSaving}
              onCancelEdit={exitEditMode}
            />
          )}

          <div className="flex-1 overflow-y-auto p-4 sm:p-5">{renderBody()}</div>

          {viewItem && <ItemMetaFooter createdAt={viewItem.createdAt} updatedAt={viewItem.updatedAt} />}
        </SheetContent>
      </Sheet>

      {/* Outside the Sheet so it isn't a nested dialog (nested dialogs render no backdrop) */}
      {item && (
        <DeleteItemDialog
          open={isDeleteDialogOpen}
          itemTitle={summary?.title ?? item.title}
          isDeleting={isDeleting}
          onOpenChange={setIsDeleteDialogOpen}
          onConfirm={handleConfirmDelete}
        />
      )}
    </>
  );
}
