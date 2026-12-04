'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, Plus } from 'lucide-react';
import { createItem } from '@/actions/items';
import { useDashboardContext } from '@/context/DashboardContext';
import { useLockBodyScroll } from '@/hooks/use-lock-body-scroll';
import { useFilePicker } from '@/hooks/use-file-picker';
import { isUploadKind, titleFromFileName, validateUploadFile } from '@/lib/file-upload';
import { createFileItemRequest } from '@/lib/item-api';
import { isSupportedLanguage } from '@/lib/languages';
import {
  buildCreatePayload,
  EMPTY_ITEM_DRAFT,
  isCreatableItemType,
  type CreatableItemType,
  type CreateItemFieldErrors,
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
import FileUpload from './item-drawer/FileUpload';
import { SECTION_LABEL, TYPE_ICON_TILE, typeColorStyle } from './item-drawer/item-styles';

const FORM_ID = 'create-item-form';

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
  // Upload progress of a file / image while it is being created
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  useLockBodyScroll(isNewItemDialogOpen);

  const selectedType = pickedType ?? pageType;
  const selectedTypeInfo = itemTypes.find((t) => t.name.toLowerCase() === selectedType);
  const uploadKind = isUploadKind(selectedType) ? selectedType : null;
  const picker = useFilePicker(uploadKind ?? 'file');
  const canSubmit =
    draft.title.trim() !== '' &&
    (selectedType !== 'link' || draft.url.trim() !== '') &&
    (!uploadKind || picker.file !== null) &&
    !isSaving;

  const resetForm = () => {
    setPickedType(null);
    setDraft(EMPTY_ITEM_DRAFT);
    setFieldErrors({});
    setUploadProgress(null);
    picker.reset();
  };

  const handleSelectFile = (file: File) => {
    setFieldErrors((errors) => ({ ...errors, file: undefined }));
    // An empty title, or one filled from the previous file, follows the file name.
    // A file the client already rejects leaves the title alone.
    const previousFile = picker.state.status === 'empty' ? null : picker.state.file;
    const autoTitle = previousFile ? titleFromFileName(previousFile.name) : '';
    if (uploadKind && !validateUploadFile(file, uploadKind)) {
      setDraft((d) => (d.title.trim() && d.title !== autoTitle ? d : { ...d, title: titleFromFileName(file.name) }));
    }
    picker.select(file);
  };

  // File / image: the file is uploaded with the item, in one request, only now
  const createWithFile = (file: File) =>
    createFileItemRequest(buildCreatePayload(selectedType, draft), file, { onProgress: setUploadProgress });

  const handleOpenChange = (open: boolean) => {
    // Keep the dialog up while the request runs
    if (!open && isSaving) return;
    setIsNewItemDialogOpen(open);
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;

    setIsSaving(true);
    if (uploadKind) setUploadProgress(0);
    try {
      const result = uploadKind && picker.file
        ? await createWithFile(picker.file)
        : await createItem(buildCreatePayload(selectedType, draft));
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
      setUploadProgress(null);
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
      <DialogContent
        style={typeColorStyle(selectedTypeInfo?.color)}
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 p-0 bg-zinc-950 text-zinc-200 ring-zinc-800 sm:max-w-lg"
      >
        <DialogHeader className="flex-row items-center gap-3 px-4 sm:px-5 pt-4 pb-3 pr-12 border-b border-zinc-800/80">
          <span className={TYPE_ICON_TILE} aria-hidden="true">
            {selectedTypeInfo && <DynamicIcon name={selectedTypeInfo.icon} className="h-4.5 w-4.5" />}
          </span>
          <div className="min-w-0 space-y-0.5">
            <DialogTitle className="text-zinc-100">
              New <span className="capitalize text-(--type-color)">{selectedType}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">Save a snippet, prompt, command, note, link, file or image.</DialogDescription>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-5">
          <div className="space-y-1.5">
            <label id="create-item-type-label" className={SECTION_LABEL}>Type</label>
            <Select
              value={selectedType}
              onValueChange={(value) => {
                if (typeof value === 'string' && isCreatableItemType(value)) {
                  if (value !== selectedType) picker.reset();
                  setPickedType(value);
                  setFieldErrors({});
                  // A snippet language doesn't carry over to a command (and the other way round)
                  setDraft((d) => (d.language && !isSupportedLanguage(d.language, value) ? { ...d, language: '' } : d));
                }
              }}
            >
              <SelectTrigger
                aria-labelledby="create-item-type-label"
                className="h-10 rounded-xl border-[color-mix(in_srgb,var(--type-color)_30%,transparent)] bg-[color-mix(in_srgb,var(--type-color)_7%,transparent)] text-zinc-200 capitalize hover:border-[color-mix(in_srgb,var(--type-color)_50%,transparent)] focus-visible:border-[color-mix(in_srgb,var(--type-color)_60%,transparent)] focus-visible:ring-[color-mix(in_srgb,var(--type-color)_18%,transparent)]"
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
                      {type.proOnly && (
                        <span className="text-[10px] font-semibold tracking-wide text-(--type-color)">PRO</span>
                      )}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {uploadKind && (
            <div className="space-y-1.5">
              <span className={SECTION_LABEL}>{uploadKind === 'image' ? 'Image' : 'File'}</span>
              <FileUpload
                id={`${FORM_ID}-file`}
                kind={uploadKind}
                state={picker.state}
                onSelect={handleSelectFile}
                onRemove={() => {
                  setFieldErrors((errors) => ({ ...errors, file: undefined }));
                  picker.reset();
                }}
                progress={uploadProgress}
                error={fieldErrors.file?.[0]}
              />
            </div>
          )}

          <ItemEditForm
            formId={FORM_ID}
            typeName={selectedType}
            typeColor={selectedTypeInfo?.color}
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
            className="border border-[color-mix(in_srgb,var(--type-color)_45%,transparent)] bg-[color-mix(in_srgb,var(--type-color)_22%,transparent)] text-zinc-50 hover:bg-[color-mix(in_srgb,var(--type-color)_32%,transparent)]"
          >
            {isSaving ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
            {!isSaving ? 'Create Item' : uploadProgress !== null && uploadProgress < 100 ? `Uploading ${uploadProgress}%` : 'Creating'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
