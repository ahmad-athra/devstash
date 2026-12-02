'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Save, AlertCircle } from 'lucide-react';
import { Item, ItemSummary } from '@/types/dashboard';
import { deleteItem, updateItem, type ItemFieldErrors } from '@/actions/items';
import { useDashboardContext } from '@/context/DashboardContext';
import { useItemDetail } from '@/hooks/use-item-detail';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';
import { isLocalItemId } from '@/lib/item-ids';
import {
  buildUpdatePayload,
  createItemDraft,
  getEditableFields,
  parseTagInput,
  type ItemDraft,
} from '@/lib/item-schema';
import { toItemSummary } from '@/lib/utils';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import ItemDrawerHeader from './item-drawer/ItemDrawerHeader';
import ItemDetailView from './item-drawer/ItemDetailView';
import ItemDetailSkeleton from './item-drawer/ItemDetailSkeleton';
import DeleteItemDialog from './item-drawer/DeleteItemDialog';
import ItemEditForm from './item-drawer/ItemEditForm';
import ItemForm, { FALLBACK_ITEM_TYPE } from './item-drawer/ItemForm';
import ItemMetaFooter from './item-drawer/ItemMetaFooter';

interface ItemDrawerProps {
  isOpen: boolean;
  item: ItemSummary | null; // card data of the opened item; null when creating a new item
  onClose: () => void;
  onSave: (item: Item, onSuccess?: () => void) => void;
  proMode: boolean;
}

const CREATE_FORM_ID = 'item-drawer-form';
const EDIT_FORM_ID = 'item-drawer-edit-form';

// Items created in this session only exist in client state, so there is nothing to fetch
const isPersistedItem = (item: ItemSummary | null): item is ItemSummary => item !== null && !isLocalItemId(item.id);

// Apply an edit to an item that only exists in client state (no server round trip)
function applyDraftLocally(item: Item, draft: ItemDraft): Item {
  const fields = getEditableFields(item.itemType.name);
  const optional = (value: string) => value.trim() || undefined;
  return {
    ...item,
    title: draft.title.trim(),
    description: optional(draft.description),
    content: fields.content ? optional(draft.content) : item.content,
    language: fields.language ? optional(draft.language) : item.language,
    url: fields.url ? optional(draft.url) : item.url,
    tags: parseTagInput(draft.tags).map((name) => ({ id: `tag-${name}`, name })),
    updatedAt: new Date().toISOString(),
  };
}

export default function ItemDrawer({ isOpen, item, onClose, onSave, proMode }: ItemDrawerProps) {
  const router = useRouter();
  const {
    items,
    setItems,
    itemTypes,
    itemDetails,
    cacheItemDetail,
    removeItem,
    confirmDialog,
    handleToggleItemFavorite,
    handleToggleItemPin,
  } = useDashboardContext();
  const typeMap = useMemo(() => new Map(itemTypes.map((t) => [t.name.toLowerCase(), t])), [itemTypes]);

  // Focus the panel itself on open (not the first icon button, which would show a focus ring)
  const contentRef = useRef<HTMLDivElement>(null);
  const [formTypeKey, setFormTypeKey] = useState<string | null>(null);
  const [draftFlags, setDraftFlags] = useState({ isFavorite: false, isPinned: false });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ItemDraft | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ItemFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Keep the newest copy in the cache: local edits are client-only, so they can be newer than the database
  const handleDetailLoaded = useCallback(
    (fetched: Item) => {
      const current = itemDetails[fetched.id];
      if (!current || fetched.updatedAt >= current.updatedAt) cacheItemDetail(fetched);
    },
    [itemDetails, cacheItemDetail]
  );

  const detail = useItemDetail(isOpen && isPersistedItem(item) ? item.id : null, handleDetailLoaded);
  useLockBodyScroll(isOpen);

  const isNew = item === null;

  // Card data (lists) reflects favorite / pin toggles; full detail comes from the cache or the fetch
  const summary = item ? items.find((i) => i.id === item.id) ?? item : null;
  const fullItem = item ? itemDetails[item.id] ?? detail.item : null;
  const viewItem = useMemo<Item | null>(
    () => (fullItem && summary ? { ...fullItem, isFavorite: summary.isFavorite, isPinned: summary.isPinned } : null),
    [fullItem, summary]
  );

  // Inline edit of an existing item; it always starts from the full detail, never from card data
  const editDraft = !isNew && editingId === item.id && viewItem ? draft : null;
  const isEditing = editDraft !== null;

  // A local item without cached detail, or a failed fetch, can't be shown
  const loadFailed = !viewItem && item !== null && (detail.error !== null || !isPersistedItem(item));

  const isFavorite = summary ? summary.isFavorite : draftFlags.isFavorite;
  const isPinned = summary ? summary.isPinned : draftFlags.isPinned;

  const headerType =
    (isNew && formTypeKey && typeMap.get(formTypeKey)) ||
    summary?.itemType ||
    typeMap.get('snippet') ||
    FALLBACK_ITEM_TYPE;
  const headerTitle = summary?.title ?? 'New DevStash Item';

  const exitEditMode = () => {
    setEditingId(null);
    setDraft(null);
    setFieldErrors({});
  };

  const resetDrawerState = () => {
    exitEditMode();
    setFormTypeKey(null);
    setDraftFlags({ isFavorite: false, isPinned: false });
  };

  const handleClose = () => {
    // Confirmation dialogs sit on top of the drawer; let them handle Escape / clicks themselves
    if (confirmDialog || isDeleteDialogOpen) return;
    resetDrawerState();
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

    if (!isPersistedItem(item)) {
      onSave(applyDraftLocally(viewItem, editDraft), exitEditMode);
      return;
    }

    setIsSaving(true);
    try {
      const result = await updateItem(item.id, buildUpdatePayload(viewItem.itemType.name, editDraft));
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
    else setDraftFlags((f) => ({ ...f, isFavorite: !f.isFavorite }));
  };

  const handleTogglePin = (e: React.MouseEvent) => {
    if (item) handleToggleItemPin(item.id, e);
    else setDraftFlags((f) => ({ ...f, isPinned: !f.isPinned }));
  };

  const finishDelete = (id: string, title: string) => {
    setIsDeleteDialogOpen(false);
    resetDrawerState();
    onClose();
    removeItem(id);
    toast.success(`Deleted "${title}"`);
  };

  const handleConfirmDelete = async () => {
    if (!item || isDeleting) return;
    const { id, title } = item;

    // Never saved to the database: removing it from client state is the whole delete
    if (!isPersistedItem(item)) {
      finishDelete(id, title);
      return;
    }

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

  const handleCreate = (created: Item) => {
    onSave(created, handleClose);
  };

  const renderBody = () => {
    if (isNew) {
      return (
        <ItemForm
          key="new"
          formId={CREATE_FORM_ID}
          item={null}
          isFavorite={isFavorite}
          isPinned={isPinned}
          proMode={proMode}
          onSubmit={handleCreate}
          onTypeChange={setFormTypeKey}
        />
      );
    }
    if (editDraft && viewItem) {
      return (
        <ItemEditForm
          formId={EDIT_FORM_ID}
          item={viewItem}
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
          <ItemDrawerHeader
            itemType={headerType}
            title={headerTitle}
            isFavorite={isFavorite}
            isPinned={isPinned}
            isEditing={isEditing}
            canEditOrDelete={!isNew}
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

          <div className="flex-1 overflow-y-auto p-4 sm:p-5">{renderBody()}</div>

          {!isNew && viewItem && (
            <ItemMetaFooter createdAt={viewItem.createdAt} updatedAt={viewItem.updatedAt} />
          )}

          {isNew && (
            <div className="px-4 sm:px-5 py-4 border-t border-zinc-800/80 bg-zinc-950/20 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl text-xs font-semibold transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                form={CREATE_FORM_ID}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-blue-500/10 hover:shadow-blue-500/20 active:scale-[0.98]"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Create Item</span>
              </button>
            </div>
          )}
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
