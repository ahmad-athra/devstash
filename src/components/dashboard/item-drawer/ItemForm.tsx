'use client';

import React, { useMemo, useState } from 'react';
import { X, Link as LinkIcon, UploadCloud, ChevronDown } from 'lucide-react';
import { Item, ContentType, Tag, ItemType } from '@/types/dashboard';
import { useDashboardContext } from '@/context/DashboardContext';
import { createLocalItemId } from '@/lib/item-ids';
import { DynamicIcon } from '../DynamicIcon';

interface ItemFormProps {
  formId: string;
  /** null when creating a new item */
  item: Item | null;
  isFavorite: boolean;
  isPinned: boolean;
  proMode: boolean;
  onSubmit: (item: Item) => void;
  onTypeChange: (typeKey: string) => void;
}

export const FALLBACK_ITEM_TYPE: ItemType = {
  id: 'type-snippet',
  name: 'snippet',
  icon: 'Code',
  color: '#3b82f6',
  contentType: 'TEXT',
  proOnly: false,
};

const LABEL = 'text-[10px] font-bold text-zinc-500 uppercase tracking-widest';
const INPUT =
  'w-full bg-zinc-900 border border-zinc-800 focus:border-zinc-700/80 text-zinc-200 placeholder-zinc-600 rounded-xl focus:outline-hidden';

const LANGUAGES: { value: string; label: string }[] = [
  { value: 'plaintext', label: 'Plain Text' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'sql', label: 'SQL' },
  { value: 'bash', label: 'Bash / Shell' },
  { value: 'json', label: 'JSON' },
  { value: 'markdown', label: 'Markdown' },
];

const DEFAULT_LANGUAGE_BY_TYPE: Record<string, string> = {
  snippet: 'typescript',
  command: 'bash',
  prompt: 'markdown',
};

// Edit / create form for an item. Mount it with a `key` so it re-initializes per item.
export default function ItemForm({
  formId,
  item,
  isFavorite,
  isPinned,
  proMode,
  onSubmit,
  onTypeChange,
}: ItemFormProps) {
  const { itemTypes, collections } = useDashboardContext();
  const typeMap = useMemo(() => new Map(itemTypes.map((t) => [t.name.toLowerCase(), t])), [itemTypes]);

  const [title, setTitle] = useState(item?.title ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [itemTypeKey, setItemTypeKey] = useState(item?.itemType.name ?? 'snippet');
  const [contentType, setContentType] = useState<ContentType>(item?.contentType ?? 'TEXT');
  const [content, setContent] = useState(item?.content ?? '');
  const [url, setUrl] = useState(item?.url ?? '');
  const [fileName, setFileName] = useState(item?.fileName ?? '');
  const [fileSize, setFileSize] = useState<number | undefined>(item?.fileSize);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<Tag[]>(item?.tags ?? []);
  const [selectedCollections, setSelectedCollections] = useState<{ id: string; name: string }[]>(
    item?.collections ?? []
  );
  const [language, setLanguage] = useState(item?.language ?? 'plaintext');

  const handleItemTypeChange = (key: string) => {
    setItemTypeKey(key);
    onTypeChange(key);
    const selectedType = typeMap.get(key);
    if (selectedType) setContentType(selectedType.contentType);
    setLanguage(DEFAULT_LANGUAGE_BY_TYPE[key] ?? 'plaintext');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedType = typeMap.get(itemTypeKey) ?? typeMap.get('snippet') ?? FALLBACK_ITEM_TYPE;
    onSubmit({
      id: item?.id ?? createLocalItemId(),
      title,
      description,
      contentType,
      content: contentType === 'TEXT' ? content : undefined,
      url: contentType === 'URL' ? url : undefined,
      fileName: contentType === 'FILE' ? fileName : undefined,
      fileSize: contentType === 'FILE' ? fileSize || 1024 : undefined,
      language: contentType === 'TEXT' ? language : undefined,
      isFavorite,
      isPinned,
      itemType: selectedType,
      tags,
      collections: selectedCollections,
      createdAt: item?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    // Enter in the tag input adds a tag instead of submitting the form
    e.preventDefault();
    const name = tagInput.trim().toLowerCase();
    if (name && !tags.some((t) => t.name.toLowerCase() === name)) {
      setTags([...tags, { id: `tag-${Date.now()}`, name }]);
    }
    setTagInput('');
  };

  const toggleCollection = (col: { id: string; name: string }) => {
    setSelectedCollections((prev) =>
      prev.some((sc) => sc.id === col.id) ? prev.filter((sc) => sc.id !== col.id) : [...prev, col]
    );
  };

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <span className={LABEL}>Item Type</span>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {itemTypes.map((type) => {
            const isSelected = itemTypeKey === type.name.toLowerCase();
            const locked = type.proOnly && !proMode;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => handleItemTypeChange(type.name.toLowerCase())}
                disabled={locked}
                style={{ borderColor: isSelected ? type.color : undefined }}
                className={`flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-xl border text-[11px] transition-all capitalize relative ${
                  isSelected
                    ? 'bg-zinc-800 text-white font-semibold'
                    : 'bg-zinc-900/40 border-zinc-800/80 text-zinc-400 hover:bg-zinc-900/80 hover:text-zinc-200'
                } ${locked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <span style={{ color: type.color }}>
                  <DynamicIcon name={type.icon} className="h-4 w-4" />
                </span>
                <span>{type.name}</span>
                {type.proOnly && (
                  <span className={`absolute top-1 right-1 text-[7px] px-1 rounded font-mono ${proMode ? 'bg-purple-950/20 text-purple-400' : 'bg-zinc-800 text-zinc-500'}`}>
                    {proMode ? 'PRO' : '🔒'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${formId}-title`} className={LABEL}>Title</label>
        <input
          id={`${formId}-title`}
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Next.js Auth Middleware Setup"
          className={`${INPUT} px-3.5 py-2 text-sm`}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor={`${formId}-description`} className={LABEL}>Description (Optional)</label>
        <textarea
          id={`${formId}-description`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="A short note explaining what this stash is about..."
          rows={2}
          className={`${INPUT} px-3.5 py-2 text-sm resize-none`}
        />
      </div>

      {itemTypeKey === 'snippet' && (
        <div className="space-y-1.5">
          <label htmlFor={`${formId}-language`} className={LABEL}>Language</label>
          <div className="relative">
            <select
              id={`${formId}-language`}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className={`${INPUT} pl-3.5 pr-10 py-2.5 text-sm cursor-pointer appearance-none`}
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3.5 top-3 h-4 w-4 text-zinc-500 pointer-events-none" />
          </div>
        </div>
      )}

      {contentType === 'TEXT' && (
        <div className="space-y-1.5">
          <label htmlFor={`${formId}-content`} className={LABEL}>Content Editor (Markdown / Code)</label>
          <textarea
            id={`${formId}-content`}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Paste code blocks, prompts instructions, notes..."
            rows={8}
            className={`${INPUT} px-3.5 py-3.5 text-xs font-mono`}
          />
        </div>
      )}

      {contentType === 'URL' && (
        <div className="space-y-1.5">
          <label htmlFor={`${formId}-url`} className={LABEL}>URL Link</label>
          <div className="relative">
            <LinkIcon className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
            <input
              id={`${formId}-url`}
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/docs"
              className={`${INPUT} pl-10 pr-4 py-2 text-sm`}
            />
          </div>
        </div>
      )}

      {contentType === 'FILE' && (
        <div className="space-y-2">
          <span className={LABEL}>File Attachment</span>
          {fileName ? (
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-zinc-800 bg-zinc-900/60">
              <div className="flex items-center gap-2 truncate">
                <DynamicIcon name={itemTypeKey === 'image' ? 'Image' : 'File'} className="h-4 w-4 text-zinc-400 shrink-0" />
                <span className="text-xs text-zinc-200 truncate">{fileName}</span>
              </div>
              <button
                type="button"
                onClick={() => { setFileName(''); setFileSize(undefined); }}
                className="text-xs text-red-500 hover:text-red-400 font-semibold"
              >
                Remove
              </button>
            </div>
          ) : (
            <div className="border border-dashed border-zinc-800/80 hover:border-zinc-700 rounded-xl p-6 flex flex-col items-center justify-center text-center bg-zinc-900/10 transition-colors">
              <UploadCloud className="h-8 w-8 text-zinc-500 mb-2" />
              <p className="text-xs font-semibold text-zinc-300">Drag & drop your file here, or click to upload</p>
              <p className="text-[10px] text-zinc-500 mt-1">Uploads up to 20MB are supported for Cloudflare R2</p>
              <input
                type="file"
                id={`${formId}-file`}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setFileName(file.name);
                    setFileSize(file.size);
                  }
                }}
              />
              <label htmlFor={`${formId}-file`} className="mt-3 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium rounded-lg cursor-pointer">
                Select File
              </label>
            </div>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor={`${formId}-tags`} className={LABEL}>Tags (Press Enter to add)</label>
        <div className="flex flex-wrap gap-1.5 p-2 bg-zinc-900 border border-zinc-800 rounded-xl">
          {tags.map((tag) => (
            <span key={tag.id} className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono text-xs border border-zinc-700/30">
              <span>#{tag.name}</span>
              <button
                type="button"
                aria-label={`Remove tag ${tag.name}`}
                onClick={() => setTags(tags.filter((t) => t.id !== tag.id))}
                className="hover:text-red-400 text-zinc-500 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <input
            id={`${formId}-tags`}
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleAddTag}
            placeholder={tags.length === 0 ? 'Add tags...' : ''}
            className="flex-1 min-w-[80px] bg-transparent text-xs text-zinc-200 placeholder-zinc-600 focus:outline-hidden border-none p-0.5"
          />
        </div>
      </div>

      {collections.length > 0 && (
        <div className="space-y-1.5">
          <span className={LABEL}>Collections</span>
          <div className="flex flex-wrap gap-2">
            {collections.map((col) => {
              const isSelected = selectedCollections.some((sc) => sc.id === col.id);
              return (
                <button
                  key={col.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleCollection({ id: col.id, name: col.name })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    isSelected
                      ? 'bg-blue-600/20 border-blue-500/50 text-blue-400'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  {col.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </form>
  );
}
