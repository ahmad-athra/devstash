'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion, useInView, useReducedMotion } from 'motion/react';
import { Search, Sparkles, FolderOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { searchItems } from '@/lib/command-search';
import { DEMO_ITEMS, LANDING_TYPES, TYPE_BY_KEY } from './landing-data';

// Starts at the `still` frame (same on server and client, and the final look under reduced motion),
// then ticks through 0..count-1 every `ms` while the element is on screen and motion is allowed.
function useTicker(ref: React.RefObject<HTMLElement | null>, count: number, ms: number, still = 0) {
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(still);

  useEffect(() => {
    if (!inView || reduce) return;
    const id = window.setInterval(() => setTick((t) => (t + 1) % count), ms);
    return () => window.clearInterval(id);
  }, [inView, reduce, count, ms]);

  return tick;
}

// 7 item types: the highlight cycles through the type chips
export function TypesPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const active = useTicker(ref, LANDING_TYPES.length, 1400);
  return (
    <div ref={ref} className="flex flex-wrap gap-2" aria-hidden="true">
      {LANDING_TYPES.map((t, i) => (
        <span
          key={t.key}
          className={cn(
            'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all duration-500',
            i === active ? cn(t.bg, t.text, t.border, 'scale-105') : 'border-zinc-800 bg-zinc-900/60 text-zinc-500'
          )}
        >
          <t.icon className="h-3.5 w-3.5" />
          {t.label}
          {t.pro && <span className="text-[9px] font-bold text-prompt">PRO</span>}
        </span>
      ))}
    </div>
  );
}

const SEARCH_QUERIES = ['docker', 'react hook', 'prompt', 'git'];

// ⌘K: a query types itself out and the result list filters live
export function SearchPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const step = useTicker(ref, SEARCH_QUERIES.length * 8, 160, 7);
  const query = SEARCH_QUERIES[Math.floor(step / 8)];
  const typed = query.slice(0, Math.min(step % 8, query.length));
  const results = searchItems(DEMO_ITEMS, typed).slice(0, 4);

  return (
    <div ref={ref} aria-hidden="true" className="rounded-xl border border-zinc-800 bg-zinc-950/80 shadow-xl">
      <div className="flex items-center gap-2 border-b border-zinc-800 px-3 py-2.5 text-sm">
        <Search className="h-4 w-4 text-zinc-500" />
        <span className="font-mono text-zinc-200">
          {typed}
          <span className="ml-px inline-block h-4 w-px translate-y-0.5 animate-pulse bg-zinc-300" />
        </span>
        <kbd className="ml-auto rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">⌘K</kbd>
      </div>
      <ul className="p-1.5">
        {results.map((item) => {
          const t = TYPE_BY_KEY[item.type];
          return (
            <li key={item.id} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-zinc-300">
              <span className={cn('flex size-5 items-center justify-center rounded', t.bg, t.text)}>
                <t.icon className="h-3 w-3" />
              </span>
              <span className="truncate">{item.title}</span>
              <span className="ml-auto font-mono text-[10px] text-zinc-600">{t.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const GROUPINGS = [
  { name: 'React Patterns', ids: ['d1', 'd5', 'd7'] },
  { name: 'DevOps', ids: ['d2', 'd4', 'd9'] },
];

// Collections: cards regroup into a different collection every few seconds
export function CollectionsPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const group = GROUPINGS[useTicker(ref, GROUPINGS.length, 2800)];
  const items = DEMO_ITEMS.filter((d) => group.ids.includes(d.id));

  return (
    <div ref={ref} aria-hidden="true" className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
        <FolderOpen className="h-3.5 w-3.5 text-command" />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={group.name} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
            {group.name}
          </motion.span>
        </AnimatePresence>
      </div>
      <LayoutGroup>
        <ul className="space-y-1.5">
          <AnimatePresence initial={false} mode="popLayout">
            {items.map((item) => {
              const t = TYPE_BY_KEY[item.type];
              return (
                <motion.li
                  key={item.id}
                  layout
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1.5 text-xs text-zinc-300"
                >
                  <span className={cn('size-2 rounded-full', t.dot)} />
                  <span className="truncate">{item.title}</span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </LayoutGroup>
    </div>
  );
}

const AI_TAGS = ['react', 'hooks', 'state', 'storage'];
const AI_EXPLANATION =
  'Reads the saved value once on mount, falls back to the initial value, and keeps the key in sync.';

// AI (Pro): suggested tags pop in, then an explanation streams out
export function AiPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const steps = AI_TAGS.length + 24;
  const step = useTicker(ref, steps + 8, 140, steps);
  const tagsShown = Math.min(step, AI_TAGS.length);
  const textShown = Math.max(0, step - AI_TAGS.length);
  const text = AI_EXPLANATION.slice(0, Math.round((textShown / 24) * AI_EXPLANATION.length));

  return (
    <div ref={ref} aria-hidden="true" className="space-y-3">
      <div className="flex min-h-7 flex-wrap items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 text-prompt" />
        {AI_TAGS.slice(0, tagsShown).map((tag) => (
          <motion.span
            key={tag}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-md border border-prompt/30 bg-prompt/10 px-2 py-0.5 font-mono text-[11px] text-prompt"
          >
            #{tag}
          </motion.span>
        ))}
      </div>
      <div className="min-h-16 rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-xs leading-relaxed text-zinc-300">
        <span className="mb-1 block font-semibold text-prompt">Explain this code</span>
        {text}
        {textShown > 0 && textShown < 24 && <span className="ml-px inline-block h-3 w-1.5 animate-pulse bg-prompt/70 align-middle" />}
      </div>
    </div>
  );
}
