'use client';

import React, { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import { Code2, Bookmark, MessageSquare, FileText, GitBranch, FolderTree, Layers, Search } from 'lucide-react';
import { LANDING_TYPES } from './landing-data';
import { cn } from '@/lib/utils';

const SOURCES = [
  { label: 'VS Code', icon: Code2, x: -130, y: -95 },
  { label: 'Bookmarks', icon: Bookmark, x: 120, y: -110 },
  { label: 'Chat logs', icon: MessageSquare, x: -150, y: 40 },
  { label: '.txt files', icon: FileText, x: 140, y: 30 },
  { label: 'Gists', icon: GitBranch, x: -50, y: 125 },
  { label: 'Random folders', icon: FolderTree, x: 80, y: 120 },
];

// Tool icons drift apart, then fly into one DevStash card when the section is in view
export default function ScatterToStash() {
  const ref = useRef<HTMLDivElement>(null);
  const together = useInView(ref, { amount: 0.6 });

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="relative mx-auto flex h-[320px] w-full max-w-[420px] items-center justify-center overflow-hidden rounded-3xl border border-zinc-800/80 bg-zinc-900/30 landing-dots"
    >
      {SOURCES.map(({ label, icon: Icon, x, y }, i) => (
        <motion.div
          key={label}
          className="absolute flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-400 shadow-lg"
          initial={false}
          animate={together ? { x: 0, y: 0, scale: 0.4, opacity: 0 } : { x: x * 0.85, y, scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 90, damping: 16, delay: together ? i * 0.06 : 0 }}
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </motion.div>
      ))}

      <motion.div
        className="relative w-60 rounded-2xl border border-zinc-700/80 bg-zinc-900/95 p-4 shadow-2xl shadow-blue-500/10"
        initial={false}
        animate={together ? { scale: 1, opacity: 1 } : { scale: 0.85, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 120, damping: 16, delay: together ? 0.35 : 0 }}
      >
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-linear-to-tr from-blue-600 to-purple-600 text-white">
            <Layers className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold text-white">DevStash</span>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/80 px-2.5 py-1.5 text-xs text-zinc-500">
          <Search className="h-3.5 w-3.5" /> Search everything…
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {LANDING_TYPES.map((t) => (
            <span key={t.key} className={cn('flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium', t.bg, t.text)}>
              <t.icon className="h-3 w-3" />
              {t.label}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
