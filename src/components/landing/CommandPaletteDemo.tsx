'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, Copy, Check, CornerDownLeft, FolderOpen } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { searchItems } from '@/lib/command-search';
import { DEMO_ITEMS, LANDING_TYPES, TYPE_BY_KEY, type LandingTypeKey } from './landing-data';

// In-memory ⌘K playground: type to filter the demo items, ↑/↓ to move, Enter to open. Nothing is saved.
export default function CommandPaletteDemo() {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [type, setType] = useState<LandingTypeKey | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedId, setSelectedId] = useState(DEMO_ITEMS[0].id);
  const [copied, setCopied] = useState(false);

  const results = useMemo(
    () => searchItems(DEMO_ITEMS, query, type),
    [query, type]
  );
  const active = Math.min(activeIndex, Math.max(results.length - 1, 0));
  const selected = DEMO_ITEMS.find((d) => d.id === selectedId) ?? DEMO_ITEMS[0];
  const selectedType = TYPE_BY_KEY[selected.type];

  // ⌘K / Ctrl+K focuses the playground, like in the app
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.scrollIntoView({ block: 'center' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(id);
  }, [copied]);

  const updateQuery = (value: string) => {
    setQuery(value);
    setActiveIndex(0);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      setSelectedId(results[active].id);
    } else if (e.key === 'Escape') {
      updateQuery('');
    }
  };

  const copySelected = async () => {
    try {
      await navigator.clipboard.writeText(selected.content);
      setCopied(true);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/80 shadow-2xl shadow-black/50">
      <div className="flex items-center gap-2.5 border-b border-zinc-800 px-4 py-3">
        <Search className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results[active] ? `${listId}-${results[active].id}` : undefined}
          aria-label="Search the demo stash"
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Try “docker”, “react hook” or “prompt”…"
          className="min-w-0 flex-1 bg-transparent text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none"
        />
        <kbd className="hidden rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:block">⌘K</kbd>
      </div>

      <div className="flex gap-1.5 overflow-x-auto border-b border-zinc-800 px-3 py-2" role="group" aria-label="Filter by type">
        <button
          type="button"
          onClick={() => { setType(null); setActiveIndex(0); }}
          aria-pressed={type === null}
          className={cn(
            'shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
            type === null ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'
          )}
        >
          All
        </button>
        {LANDING_TYPES.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => { setType(type === t.key ? null : t.key); setActiveIndex(0); }}
            aria-pressed={type === t.key}
            className={cn(
              'flex shrink-0 items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
              type === t.key ? cn(t.bg, t.text, t.border) : 'border-transparent text-zinc-500 hover:text-zinc-300'
            )}
          >
            <t.icon className="h-3 w-3" aria-hidden="true" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-[1fr_1.15fr]">
        <ul id={listId} role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-2 md:border-r md:border-zinc-800">
          {results.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-zinc-500">No matches. Try another word.</li>
          )}
          {results.map((item, i) => {
            const t = TYPE_BY_KEY[item.type];
            const isActive = i === active;
            return (
              <li
                key={item.id}
                id={`${listId}-${item.id}`}
                role="option"
                aria-selected={isActive}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm',
                  isActive ? 'bg-zinc-800/80 text-white' : 'text-zinc-300'
                )}
              >
                <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-md', t.bg, t.text)}>
                  <t.icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 truncate">{item.title}</span>
                {isActive && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />}
              </li>
            );
          })}
        </ul>

        <div className="border-t border-zinc-800 p-4 md:border-t-0" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className={cn('text-[10px] font-bold tracking-wider uppercase', selectedType.text)}>{selectedType.label}</p>
              <p className="truncate text-sm font-semibold text-white">{selected.title}</p>
            </div>
            <button
              type="button"
              onClick={copySelected}
              aria-label="Copy content"
              title="Copy"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              {copied ? <Check className="h-4 w-4 text-link" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          <pre className="mt-3 max-h-44 overflow-auto rounded-lg border border-zinc-800 bg-zinc-900/60 p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-zinc-300">
            {selected.content}
          </pre>
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="flex items-center gap-1 text-zinc-500">
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {selected.collection}
            </span>
            {selected.tags.map((tag) => (
              <span key={tag} className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
