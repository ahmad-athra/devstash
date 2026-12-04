'use client';

import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { Item } from '@/types/dashboard';
import { highlightCode } from '@/lib/syntaxHighlighter';
import { getLanguageLabel } from '@/lib/languages';
import { isCodeEditorType } from '@/lib/code-editor';
import { isMarkdownEditorType } from '@/lib/markdown-editor';
import CodeEditor from '@/components/editor/CodeEditor';
import MarkdownEditor from '@/components/editor/MarkdownEditor';
import { DynamicIcon } from '../DynamicIcon';
import ItemAiActions from './ItemAiActions';
import { CollectionChips, TagChip } from './ItemChips';
import { CODE_SURFACE, DESCRIPTION_ACCENT, SECTION_LABEL, typeColorStyle } from './item-styles';

interface ItemDetailViewProps {
  item: Item;
  proMode: boolean;
}

const formatBytes = (bytes?: number) => (bytes ? `${(bytes / 1024).toFixed(1)} KB` : 'File asset');

// Read-only body of the item drawer
export default function ItemDetailView({ item, proMode }: ItemDetailViewProps) {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  const copyText = item.contentType === 'URL' ? item.url : item.content;
  // Snippets and commands show their content in the code editor, which has its own language label and copy button
  const isCode = item.contentType === 'TEXT' && isCodeEditorType(item.itemType.name);
  // Notes and prompts render as Markdown in the Markdown editor, which has its own copy button
  const isMarkdown = item.contentType === 'TEXT' && isMarkdownEditorType(item.itemType.name);
  const hasEditor = (isCode || isMarkdown) && Boolean(item.content);
  const showLanguage = !isCode && !isMarkdown && item.contentType === 'TEXT' && item.language && item.language !== 'plaintext';

  const handleCopy = async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      toast.success('Copied to clipboard');
      setCopied(true);
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  return (
    <div className="space-y-6" style={typeColorStyle(item.itemType.color)}>
      {item.description && (
        <section className="space-y-1.5">
          <h3 className={SECTION_LABEL}>Description</h3>
          <p className={`text-sm text-zinc-200 leading-relaxed p-3 ${DESCRIPTION_ACCENT}`}>
            {item.description}
          </p>
        </section>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className={SECTION_LABEL}>Content</h3>
            {showLanguage && (
              <span className="text-[9px] font-mono bg-zinc-900 border border-zinc-800/80 rounded px-1.5 py-0.5 text-zinc-400 uppercase tracking-wider font-semibold">
                {getLanguageLabel(item.language ?? '')}
              </span>
            )}
          </div>
          {copyText && !hasEditor && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy content"
              className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          )}
        </div>

        {isCode && item.content && (
          <CodeEditor
            value={item.content}
            language={item.language}
            fileName={item.fileName}
            title={item.title}
            ariaLabel="Content"
            readOnly
          />
        )}

        {isMarkdown && item.content && (
          <MarkdownEditor value={item.content} title={item.title} ariaLabel="Content" readOnly />
        )}

        {item.contentType === 'TEXT' && !hasEditor && (
          item.content ? (
            <div className={`${CODE_SURFACE} p-4 font-mono text-xs overflow-x-auto text-zinc-200 leading-relaxed`}>
              <pre className="whitespace-pre">
                <code dangerouslySetInnerHTML={{ __html: highlightCode(item.content, item.language || 'plaintext') }} />
              </pre>
            </div>
          ) : (
            <p className="text-xs text-zinc-500 italic">No content.</p>
          )
        )}

        {item.contentType === 'URL' && item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between p-4 rounded-xl border border-emerald-800/30 bg-emerald-950/10 text-emerald-400 hover:bg-emerald-950/15 transition-all text-xs font-mono group"
          >
            <span className="underline truncate flex-1 mr-4">{item.url}</span>
            <ExternalLink className="h-4 w-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </a>
        )}

        {item.contentType === 'FILE' && (
          <div className="flex items-center gap-3 p-4 rounded-xl border border-zinc-800 bg-zinc-900/30 min-w-0">
            <div className="p-2.5 rounded-lg bg-zinc-800 text-zinc-400 shrink-0">
              <DynamicIcon name={item.itemType.name === 'image' ? 'Image' : 'File'} className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-200 truncate">{item.fileName || 'Untitled file'}</p>
              <p className="text-xs text-zinc-500">{formatBytes(item.fileSize)}</p>
            </div>
          </div>
        )}
      </section>

      {item.tags.length > 0 && (
        <section className="space-y-1.5">
          <h3 className={SECTION_LABEL}>Tags</h3>
          <div className="flex flex-wrap gap-1.5">
            {item.tags.map((t) => (
              <TagChip key={t.id} name={t.name} />
            ))}
          </div>
        </section>
      )}

      {item.collections.length > 0 && (
        <section className="space-y-1.5">
          <h3 className={SECTION_LABEL}>Collections</h3>
          <CollectionChips collections={item.collections} />
        </section>
      )}

      <ItemAiActions proMode={proMode} />
    </div>
  );
}
