'use client';

import React, { useState } from 'react';
import { Link as LinkIcon } from 'lucide-react';
import type { ItemFieldErrors } from '@/actions/items';
import { getEditableFields, type ItemDraft } from '@/lib/item-schema';
import { getLanguageLabel, getLanguageOptions } from '@/lib/languages';
import { isCodeEditorType } from '@/lib/code-editor';
import CodeEditor from '@/components/editor/CodeEditor';
import MarkdownEditor from '@/components/editor/MarkdownEditor';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CollectionChips } from './ItemChips';
import TagsInput from './TagsInput';
import { DESCRIPTION_ACCENT, SECTION_LABEL, typeColorStyle } from './item-styles';

interface ItemEditFormProps {
  formId: string;
  /** Item type name; decides which type-specific fields are shown */
  typeName: string;
  /** Item type color; tints the form like the detail view */
  typeColor?: string;
  /** Collections the item belongs to (shown read-only); omit for a new item */
  collections?: { id: string; name: string }[];
  draft: ItemDraft;
  errors: ItemFieldErrors;
  onChange: (draft: ItemDraft) => void;
  onSubmit: () => void;
}

// Type-tinted focus; field errors stay red
const FOCUS =
  'focus:outline-hidden focus:border-[color-mix(in_srgb,var(--type-color)_60%,transparent)] focus:ring-3 focus:ring-[color-mix(in_srgb,var(--type-color)_18%,transparent)] aria-invalid:border-red-500/60 aria-invalid:focus:border-red-500/70 aria-invalid:focus:ring-red-500/20';
const INPUT = `w-full bg-zinc-900 border border-zinc-800 text-zinc-200 placeholder-zinc-600 rounded-xl transition-colors ${FOCUS}`;

const NO_LANGUAGE = '__none__';

function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="text-xs text-red-400">
      {messages[0]}
    </p>
  );
}

// Item fields form, used by the drawer's inline edit and the New Item dialog.
// Controlled by its parent, which owns save / cancel.
export default function ItemEditForm({
  formId,
  typeName,
  typeColor,
  collections = [],
  draft,
  errors,
  onChange,
  onSubmit,
}: ItemEditFormProps) {
  const fields = getEditableFields(typeName);
  const [tagError, setTagError] = useState<string | null>(null);

  const languageOptions = getLanguageOptions(typeName);
  // A stored value that isn't in the list (older free-text items) stays selectable
  const hasCustomLanguage = draft.language !== '' && !languageOptions.some((o) => o.value === draft.language);

  const update = (key: keyof ItemDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    onChange({ ...draft, [key]: e.target.value });

  const fieldProps = (key: keyof ItemDraft) => ({
    id: `${formId}-${key}`,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `${formId}-${key}-error` : undefined,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const tagMessages = tagError ? [tagError] : errors.tags;

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-5" style={typeColorStyle(typeColor)} noValidate>
      <div className="space-y-1.5">
        <label htmlFor={`${formId}-title`} className={SECTION_LABEL}>Title</label>
        <input
          {...fieldProps('title')}
          type="text"
          required
          autoFocus
          value={draft.title}
          onChange={update('title')}
          placeholder="e.g. Next.js Auth Middleware Setup"
          className={`${INPUT} px-3.5 py-2 text-sm`}
        />
        <FieldError id={`${formId}-title-error`} messages={errors.title} />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${formId}-description`} className={SECTION_LABEL}>Description</label>
        <textarea
          {...fieldProps('description')}
          value={draft.description}
          onChange={update('description')}
          placeholder="Optional: what is this item about?"
          rows={2}
          className={`w-full text-sm text-zinc-200 leading-relaxed placeholder-zinc-500 px-3.5 py-2 resize-none transition-colors ${DESCRIPTION_ACCENT} ${FOCUS}`}
        />
        <FieldError id={`${formId}-description-error`} messages={errors.description} />
      </div>

      {fields.content && isCodeEditorType(typeName) && (
        <div className="space-y-1.5">
          <span className={SECTION_LABEL}>Content</span>
          <CodeEditor
            value={draft.content}
            language={draft.language}
            onChange={(content) => onChange({ ...draft, content })}
            ariaLabel="Content"
            invalid={Boolean(errors.content)}
            placeholder={typeName === 'command' ? 'e.g. git log --oneline -10' : 'Paste or write your code...'}
            title={draft.title}
            {...(fields.fileName && {
              fileName: draft.fileName,
              onFileNameChange: (fileName: string) => onChange({ ...draft, fileName }),
              fileNameInvalid: Boolean(errors.fileName),
              fileNameDescribedBy: errors.fileName ? `${formId}-fileName-error` : undefined,
            })}
          />
          <FieldError id={`${formId}-fileName-error`} messages={errors.fileName} />
          <FieldError id={`${formId}-content-error`} messages={errors.content} />
        </div>
      )}

      {fields.content && !isCodeEditorType(typeName) && (
        <div className="space-y-1.5">
          <label htmlFor={`${formId}-content`} className={SECTION_LABEL}>Content</label>
          <MarkdownEditor
            id={`${formId}-content`}
            value={draft.content}
            onChange={(content) => onChange({ ...draft, content })}
            ariaLabel="Content"
            invalid={Boolean(errors.content)}
            describedBy={errors.content ? `${formId}-content-error` : undefined}
            placeholder={typeName === 'prompt' ? 'Write your prompt in Markdown...' : 'Write your note in Markdown...'}
            title={draft.title}
          />
          <FieldError id={`${formId}-content-error`} messages={errors.content} />
        </div>
      )}

      {fields.language && (
        <div className="space-y-1.5">
          <label id={`${formId}-language-label`} className={SECTION_LABEL}>Language</label>
          <Select
            value={draft.language || NO_LANGUAGE}
            onValueChange={(value) => {
              if (typeof value === 'string') onChange({ ...draft, language: value === NO_LANGUAGE ? '' : value });
            }}
          >
            <SelectTrigger
              id={`${formId}-language`}
              aria-labelledby={`${formId}-language-label`}
              aria-invalid={errors.language ? true : undefined}
              aria-describedby={errors.language ? `${formId}-language-error` : undefined}
              className={`h-10 rounded-xl border-zinc-800 bg-zinc-900 font-mono text-zinc-200 hover:border-zinc-700 focus-visible:border-[color-mix(in_srgb,var(--type-color)_60%,transparent)] focus-visible:ring-[color-mix(in_srgb,var(--type-color)_18%,transparent)] aria-invalid:border-red-500/60`}
            >
              <SelectValue>
                {draft.language ? (
                  <span className="text-(--type-color)">
                    {hasCustomLanguage ? `${draft.language} (custom)` : getLanguageLabel(draft.language)}
                  </span>
                ) : (
                  <span className="text-zinc-500">None</span>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent
              alignItemWithTrigger={false}
              className="max-h-72 bg-zinc-950 font-mono text-zinc-200 ring-zinc-800"
              style={typeColorStyle(typeColor)}
            >
              <SelectItem value={NO_LANGUAGE} label="None" className="text-zinc-500 focus:bg-zinc-900 focus:text-zinc-100">
                None
              </SelectItem>
              {hasCustomLanguage && (
                <SelectItem value={draft.language} label={draft.language} className="focus:bg-zinc-900 focus:text-zinc-100">
                  {draft.language} (custom)
                </SelectItem>
              )}
              {languageOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  label={option.label}
                  className="focus:bg-[color-mix(in_srgb,var(--type-color)_12%,transparent)] focus:text-zinc-100"
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id={`${formId}-language-error`} messages={errors.language} />
        </div>
      )}

      {fields.url && (
        <div className="space-y-1.5">
          <label htmlFor={`${formId}-url`} className={SECTION_LABEL}>URL</label>
          <div className="relative">
            <LinkIcon className="absolute left-3.5 top-2.5 h-4 w-4 text-(--type-color)" aria-hidden="true" />
            <input
              {...fieldProps('url')}
              type="url"
              value={draft.url}
              onChange={update('url')}
              placeholder="https://example.com/docs"
              className={`${INPUT} pl-10 pr-4 py-2 text-sm font-mono`}
            />
          </div>
          <FieldError id={`${formId}-url-error`} messages={errors.url} />
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor={`${formId}-tags`} className={SECTION_LABEL}>Tags</label>
        <TagsInput
          id={`${formId}-tags`}
          value={draft.tags}
          onChange={(tags) => onChange({ ...draft, tags })}
          onError={setTagError}
          invalid={Boolean(tagMessages?.length)}
          describedBy={tagMessages?.length ? `${formId}-tags-error` : `${formId}-tags-hint`}
          placeholder="react, hooks, state"
        />
        {tagMessages?.length ? (
          <FieldError id={`${formId}-tags-error`} messages={tagMessages} />
        ) : (
          <p id={`${formId}-tags-hint`} className="text-[11px] text-zinc-500">Press Enter or comma to add a tag.</p>
        )}
      </div>

      {collections.length > 0 && (
        <div className="space-y-1.5">
          <span className={SECTION_LABEL}>Collections</span>
          <CollectionChips collections={collections} />
          <p className="text-[11px] text-zinc-500">Collections are managed separately.</p>
        </div>
      )}
    </form>
  );
}
