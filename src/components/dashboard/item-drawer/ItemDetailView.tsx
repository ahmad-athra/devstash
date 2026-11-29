'use client';

import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Copy, Check, ExternalLink, Folder } from 'lucide-react';
import { Item } from '@/types/dashboard';
import { useDashboardContext } from '@/context/DashboardContext';
import { highlightCode } from '@/lib/syntaxHighlighter';
import { getCollectionThemeColor } from '@/lib/utils';
import { getTagColor } from '@/lib/tag-colors';
import { DynamicIcon } from '../DynamicIcon';
import ItemAiActions from './ItemAiActions';

interface ItemDetailViewProps {
  item: Item;
  proMode: boolean;
}

const SECTION_LABEL = 'text-[10px] font-bold text-zinc-500 uppercase tracking-widest';

// Neutral fallback when a collection isn't in the loaded list
const NEUTRAL_COLOR = 'var(--color-tag-neutral)';

// Tinted chip driven by a --chip-color CSS variable
const CHIP =
  'text-(--chip-color) bg-[color-mix(in_srgb,var(--chip-color)_10%,transparent)] border border-[color-mix(in_srgb,var(--chip-color)_28%,transparent)]';

const chipStyle = (color: string) => ({ '--chip-color': color }) as React.CSSProperties;

const formatBytes = (bytes?: number) => (bytes ? `${(bytes / 1024).toFixed(1)} KB` : 'File asset');

// Read-only body of the item drawer
export default function ItemDetailView({ item, proMode }: ItemDetailViewProps) {
  const { collections } = useDashboardContext();
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  const copyText = item.contentType === 'URL' ? item.url : item.content;
  const showLanguage = item.contentType === 'TEXT' && item.language && item.language !== 'plaintext';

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

  const collectionColor = (id: string) => {
    const col = collections.find((c) => c.id === id);
    return col ? getCollectionThemeColor(col) : NEUTRAL_COLOR;
  };

  return (
    <div className="space-y-6" style={{ '--type-color': item.itemType.color } as React.CSSProperties}>
      {item.description && (
        <section className="space-y-1.5">
          <h3 className={SECTION_LABEL}>Description</h3>
          <p className="text-sm text-zinc-200 leading-relaxed p-3 rounded-r-xl rounded-l-sm border border-l-[3px] border-[color-mix(in_srgb,var(--type-color)_18%,transparent)] border-l-(--type-color) bg-[color-mix(in_srgb,var(--type-color)_7%,transparent)]">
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
                {item.language}
              </span>
            )}
          </div>
          {copyText && (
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

        {item.contentType === 'TEXT' && (
          item.content ? (
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4 font-mono text-xs overflow-x-auto text-zinc-200 leading-relaxed shadow-inner">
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
              <span key={t.id} style={chipStyle(getTagColor(t.name))} className={`${CHIP} px-2.5 py-1 rounded-md font-mono text-xs`}>
                #{t.name}
              </span>
            ))}
          </div>
        </section>
      )}

      {item.collections.length > 0 && (
        <section className="space-y-1.5">
          <h3 className={SECTION_LABEL}>Collections</h3>
          <div className="flex flex-wrap gap-2">
            {item.collections.map((c) => (
              <span
                key={c.id}
                style={chipStyle(collectionColor(c.id))}
                className={`${CHIP} flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium`}
              >
                <Folder className="h-3.5 w-3.5 fill-[color-mix(in_srgb,var(--chip-color)_25%,transparent)]" aria-hidden="true" />
                <span className="text-zinc-200">{c.name}</span>
              </span>
            ))}
          </div>
        </section>
      )}

      <ItemAiActions proMode={proMode} />
    </div>
  );
}
