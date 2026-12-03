'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, Plus } from 'lucide-react';
import { createItem, type CreateItemFieldErrors } from '@/actions/items';
import { useDashboardContext } from '@/context/DashboardContext';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';
import {
  buildCreatePayload,
  EMPTY_ITEM_DRAFT,
  isCreatableItemType,
  type CreatableItemType,
  type ItemDraft,
} from '@/lib/item-schema';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DynamicIcon } from './DynamicIcon';
import ItemEditForm from './item-drawer/ItemEditForm';

const FORM_ID = 'create-item-form';
const LABEL = 'text-[10px] font-bold text-zinc-500 uppercase tracking-widest';

// "New Item" modal: pick a type, fill in its fields, save to the database
export default function CreateItemDialog() {
  const router = useRouter();
  const { isNewItemDialogOpen, setIsNewItemDialogOpen, itemTypes, activeFilter, addItem } = useDashboardContext();

  // The type of the page the user is on is preselected; an explicit pick wins
  const pageType = activeFilter.type === 'type' && activeFilter.value && isCreatableItemType(activeFilter.value)
    ? activeFilter.value
    : 'snippet';
  const [pickedType, setPickedType] = useState<CreatableItemType | null>(null);
  const [draft, setDraft] = useState<ItemDraft>(EMPTY_ITEM_DRAFT);
  const [fieldErrors, setFieldErrors] = useState<CreateItemFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  useLockBodyScroll(isNewItemDialogOpen);

  const selectedType = pickedType ?? pageType;
  const selectedTypeInfo = itemTypes.find((t) => t.name.toLowerCase() === selectedType);
  const canSubmit = draft.title.trim() !== '' && (selectedType !== 'link' || draft.url.trim() !== '') && !isSaving;

  const resetForm = () => {
    setPickedType(null);
    setDraft(EMPTY_ITEM_DRAFT);
    setFieldErrors({});
  };

  const handleOpenChange = (open: boolean) => {
    // Keep the dialog up while the request runs
    if (!open && isSaving) return;
    setIsNewItemDialogOpen(open);
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;

    setIsSaving(true);
    try {
      const result = await createItem(buildCreatePayload(selectedType, draft));
      if (!result.success) {
        setFieldErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }
      addItem(result.data);
      setIsNewItemDialogOpen(false);
      toast.success(`Created "${result.data.title}"`);
      router.refresh();
    } catch {
      toast.error('Could not create the item. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={isNewItemDialogOpen}
      onOpenChange={handleOpenChange}
      // Clear the form once the close animation is done, so it doesn't flash empty
      onOpenChangeComplete={(open) => {
        if (!open) resetForm();
      }}
    >
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 p-0 bg-zinc-950 text-zinc-200 ring-zinc-800 sm:max-w-lg">
        <DialogHeader className="px-4 sm:px-5 pt-4 pb-3 pr-12 border-b border-zinc-800/80">
          <DialogTitle className="text-zinc-100">New Item</DialogTitle>
          <DialogDescription className="text-xs text-zinc-500">Save a snippet, prompt, command, note or link.</DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-5">
          <div className="space-y-1.5">
            <label id="create-item-type-label" className={LABEL}>Type</label>
            <Select
              value={selectedType}
              onValueChange={(value) => {
                if (typeof value === 'string' && isCreatableItemType(value)) {
                  setPickedType(value);
                  setFieldErrors({});
                }
              }}
            >
              <SelectTrigger
                aria-labelledby="create-item-type-label"
                style={{ '--type-color': selectedTypeInfo?.color } as React.CSSProperties}
                className="h-10 rounded-xl border-zinc-800 bg-zinc-900 text-zinc-200 capitalize hover:border-zinc-700"
              >
                <SelectValue>
                  {selectedTypeInfo && (
                    <>
                      <DynamicIcon name={selectedTypeInfo.icon} className="text-(--type-color)" aria-hidden="true" />
                      {selectedTypeInfo.name}
                    </>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="bg-zinc-950 text-zinc-200 ring-zinc-800">
                {itemTypes.map((type) => {
                  const key = type.name.toLowerCase();
                  // File / image need uploads, which aren't built yet
                  const creatable = isCreatableItemType(key);
                  return (
                    <SelectItem
                      key={type.id}
                      value={key}
                      label={type.name}
                      disabled={!creatable}
                      style={{ '--type-color': type.color } as React.CSSProperties}
                      className="capitalize focus:bg-zinc-900 focus:text-zinc-100"
                    >
                      <DynamicIcon name={type.icon} className="text-(--type-color)" aria-hidden="true" />
                      <span className="flex-1">{type.name}</span>
                      {!creatable && (
                        <span className="text-[10px] font-semibold normal-case tracking-wide text-zinc-500">
                          {type.proOnly ? 'PRO · ' : ''}upload soon
                        </span>
                      )}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <ItemEditForm
            formId={FORM_ID}
            typeName={selectedType}
            draft={draft}
            errors={fieldErrors}
            onChange={setDraft}
            onSubmit={handleSubmit}
          />
        </div>

        <DialogFooter className="mx-0 mb-0 border-zinc-800 bg-zinc-900/50 px-4 sm:px-5">
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={() => handleOpenChange(false)}
            className="border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            disabled={!canSubmit}
            className="bg-blue-600 text-white hover:bg-blue-500"
          >
            {isSaving ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
            {isSaving ? 'Creating' : 'Create Item'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
