'use client';

import React from 'react';
import { Folder, Link as LinkIcon } from 'lucide-react';
import type { ItemFieldErrors } from '@/actions/items';
import { getEditableFields, type ItemDraft } from '@/lib/item-schema';

interface ItemEditFormProps {
  formId: string;
  /** Item type name; decides which type-specific fields are shown */
  typeName: string;
  /** Collections the item belongs to (shown read-only); omit for a new item */
  collections?: { id: string; name: string }[];
  draft: ItemDraft;
  errors: ItemFieldErrors;
  onChange: (draft: ItemDraft) => void;
  onSubmit: () => void;
}

const LABEL = 'text-[10px] font-bold text-zinc-500 uppercase tracking-widest';
const INPUT =
  'w-full bg-zinc-900 border border-zinc-800 focus:border-zinc-600 text-zinc-200 placeholder-zinc-600 rounded-xl focus:outline-hidden aria-invalid:border-red-500/60';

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
  collections = [],
  draft,
  errors,
  onChange,
  onSubmit,
}: ItemEditFormProps) {
  const fields = getEditableFields(typeName);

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

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="space-y-1.5">
        <label htmlFor={`${formId}-title`} className={LABEL}>Title</label>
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
        <label htmlFor={`${formId}-description`} className={LABEL}>Description</label>
        <textarea
          {...fieldProps('description')}
          value={draft.description}
          onChange={update('description')}
          placeholder="Optional: what is this item about?"
          rows={2}
          className={`${INPUT} px-3.5 py-2 text-sm resize-none`}
        />
        <FieldError id={`${formId}-description-error`} messages={errors.description} />
      </div>

      {fields.content && (
        <div className="space-y-1.5">
          <label htmlFor={`${formId}-content`} className={LABEL}>Content</label>
          <textarea
            {...fieldProps('content')}
            value={draft.content}
            onChange={update('content')}
            placeholder="Paste code, a prompt, a command or a note..."
            rows={10}
            spellCheck={false}
            className={`${INPUT} px-3.5 py-3 text-xs font-mono leading-relaxed`}
          />
          <FieldError id={`${formId}-content-error`} messages={errors.content} />
        </div>
      )}

      {fields.language && (
        <div className="space-y-1.5">
          <label htmlFor={`${formId}-language`} className={LABEL}>Language</label>
          <input
            {...fieldProps('language')}
            type="text"
            value={draft.language}
            onChange={update('language')}
            placeholder="e.g. typescript, bash"
            autoCapitalize="off"
            spellCheck={false}
            className={`${INPUT} px-3.5 py-2 text-sm font-mono`}
          />
          <FieldError id={`${formId}-language-error`} messages={errors.language} />
        </div>
      )}

      {fields.url && (
        <div className="space-y-1.5">
          <label htmlFor={`${formId}-url`} className={LABEL}>URL</label>
          <div className="relative">
            <LinkIcon className="absolute left-3.5 top-2.5 h-4 w-4 text-zinc-500" aria-hidden="true" />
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
        <label htmlFor={`${formId}-tags`} className={LABEL}>Tags</label>
        <input
          {...fieldProps('tags')}
          type="text"
          value={draft.tags}
          onChange={update('tags')}
          placeholder="react, hooks, state"
          autoCapitalize="off"
          className={`${INPUT} px-3.5 py-2 text-sm font-mono`}
        />
        <p className="text-[11px] text-zinc-500">Separate tags with commas.</p>
        <FieldError id={`${formId}-tags-error`} messages={errors.tags} />
      </div>

      {collections.length > 0 && (
        <div className="space-y-1.5">
          <span className={LABEL}>Collections</span>
          <div className="flex flex-wrap gap-2">
            {collections.map((c) => (
              <span
                key={c.id}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-zinc-800 bg-zinc-900/60 text-zinc-400"
              >
                <Folder className="h-3.5 w-3.5" aria-hidden="true" />
                {c.name}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-zinc-500">Collections are managed separately.</p>
        </div>
      )}
    </form>
  );
}
