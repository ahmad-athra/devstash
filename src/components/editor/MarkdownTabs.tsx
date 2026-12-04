'use client';

import React, { useId } from 'react';
import type { MarkdownEditorTab } from '@/lib/markdown-editor';

interface MarkdownTabsProps {
  tabs: MarkdownEditorTab[];
  active: MarkdownEditorTab;
  onChange: (tab: MarkdownEditorTab) => void;
  ariaLabel: string;
  /** Id of the panel the tabs control */
  panelId?: string;
}

const TAB_LABELS: Record<MarkdownEditorTab, string> = { write: 'Write', preview: 'Preview' };

// Write / Preview tabs of the Markdown editor header. Arrow keys move between tabs (WAI-ARIA tabs pattern).
export default function MarkdownTabs({ tabs, active, onChange, ariaLabel, panelId }: MarkdownTabsProps) {
  const baseId = useId();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const step = e.key === 'ArrowRight' ? 1 : tabs.length - 1;
    const next = tabs[(tabs.indexOf(active) + step) % tabs.length];
    onChange(next);
    document.getElementById(`${baseId}-${next}`)?.focus();
  };

  return (
    <div role="tablist" aria-label={ariaLabel} className="flex min-w-0 shrink-0 items-center gap-0.5">
      {tabs.map((tab) => {
        const selected = tab === active;
        return (
          <button
            key={tab}
            id={`${baseId}-${tab}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab)}
            onKeyDown={handleKeyDown}
            className={`h-8 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer ${
              selected ? 'bg-zinc-800/80 text-zinc-100' : 'text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-200'
            }`}
          >
            {TAB_LABELS[tab]}
          </button>
        );
      })}
    </div>
  );
}
