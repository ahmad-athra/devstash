'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'motion/react';
import { Plus, FolderOpen, Search, Tag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LANDING_TYPES, TYPE_BY_KEY } from './landing-data';

const STEPS = [
  { key: 'save', icon: Plus, title: 'Save', text: 'Paste a snippet, prompt, command or link. Pick a type and it gets its color and icon.' },
  { key: 'organize', icon: FolderOpen, title: 'Organize', text: 'Tag it, pin it, and drop it into as many collections as you like.' },
  { key: 'find', icon: Search, title: 'Find', text: 'Press ⌘K and type a few letters. The right item is on screen before you finish the word.' },
] as const;

type StepKey = (typeof STEPS)[number]['key'];

const command = TYPE_BY_KEY.command;

function SaveMockup() {
  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold text-zinc-400">New item</p>
      <div className="grid grid-cols-4 gap-1.5">
        {LANDING_TYPES.slice(0, 4).map((t) => (
          <span
            key={t.key}
            className={cn(
              'flex flex-col items-center gap-1 rounded-lg border py-2 text-[10px]',
              t.key === 'command' ? cn(t.border, t.bg, t.text) : 'border-zinc-800 text-zinc-500'
            )}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </span>
        ))}
      </div>
      <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-sm text-zinc-200">Docker cleanup</div>
      <div className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2 font-mono text-xs text-command">docker system prune -a --volumes</div>
      <div className="flex justify-end">
        <span className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">Save item</span>
      </div>
    </div>
  );
}

function OrganizeMockup() {
  return (
    <div className="space-y-3">
      <div className="relative rounded-xl border border-zinc-800 bg-zinc-900/80 p-3 pl-4">
        <span className={cn('absolute inset-y-2 left-0 w-[3px] rounded-full', command.dot)} />
        <div className="flex items-center gap-2">
          <command.icon className={cn('h-4 w-4', command.text)} />
          <span className="text-sm font-semibold text-white">Docker cleanup</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {['docker', 'devops', 'cleanup'].map((tag) => (
            <span key={tag} className="flex items-center gap-1 rounded-md bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
              <Tag className="h-3 w-3" />
              {tag}
            </span>
          ))}
        </div>
      </div>
      <p className="text-xs font-semibold text-zinc-400">Collections</p>
      <div className="flex flex-wrap gap-2">
        {[
          { name: 'DevOps', on: true },
          { name: 'Daily commands', on: true },
          { name: 'React Patterns', on: false },
        ].map((c) => (
          <span
            key={c.name}
            className={cn(
              'flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs',
              c.on ? 'border-command/40 bg-command/10 text-command' : 'border-zinc-800 text-zinc-500'
            )}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            {c.name}
          </span>
        ))}
      </div>
    </div>
  );
}

function FindMockup() {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/80">
      <div className="flex items-center gap-2 border-b border-zinc-800 px-3 py-2.5 font-mono text-sm text-zinc-200">
        <Search className="h-4 w-4 text-zinc-500" /> dock
      </div>
      <div className="p-1.5">
        <div className="flex items-center gap-2 rounded-md bg-zinc-800/80 px-2.5 py-2 text-sm text-white">
          <command.icon className={cn('h-4 w-4', command.text)} /> Docker cleanup
        </div>
        <div className="flex items-center gap-2 px-2.5 py-2 text-sm text-zinc-400">
          <TYPE_BY_KEY.prompt.icon className="h-4 w-4 text-prompt" /> Code review prompt
        </div>
      </div>
    </div>
  );
}

const MOCKUPS: Record<StepKey, () => React.ReactElement> = {
  save: SaveMockup,
  organize: OrganizeMockup,
  find: FindMockup,
};

function MockupFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 shadow-2xl shadow-black/40 sm:p-5">
      <div className="mb-4 flex gap-1.5" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-zinc-700" />
        <span className="size-2.5 rounded-full bg-zinc-700" />
        <span className="size-2.5 rounded-full bg-zinc-700" />
      </div>
      {children}
    </div>
  );
}

function Step({ step, index, onActive }: { step: (typeof STEPS)[number]; index: number; onActive: (key: StepKey) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  const inView = useInView(ref, { margin: '-45% 0px -45% 0px' });
  const Mockup = MOCKUPS[step.key];

  useEffect(() => {
    if (inView) onActive(step.key);
  }, [inView, onActive, step.key]);

  return (
    <li ref={ref} className="lg:flex lg:min-h-[60vh] lg:items-center">
      <div>
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-blue-400">
            <step.icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-mono text-xs text-zinc-500">0{index + 1}</span>
        </div>
        <h3 className="mt-4 text-2xl font-bold text-white">{step.title}</h3>
        <p className="mt-2 max-w-md text-zinc-400">{step.text}</p>
        {/* Small screens: the mockup sits under its step instead of the sticky panel */}
        <div className="mt-6 lg:hidden" aria-hidden="true">
          <MockupFrame>
            <Mockup />
          </MockupFrame>
        </div>
      </div>
    </li>
  );
}

// Save → Organize → Find, with a sticky product mockup that follows the step in view (desktop)
export default function HowItWorks() {
  const [active, setActive] = useState<StepKey>('save');
  const ActiveMockup = MOCKUPS[active];

  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
      <ol className="space-y-16 lg:space-y-0">
        {STEPS.map((step, i) => (
          <Step key={step.key} step={step} index={i} onActive={setActive} />
        ))}
      </ol>
      <div className="hidden lg:block" aria-hidden="true">
        <div className="sticky top-[30vh]">
          <MockupFrame>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
              >
                <ActiveMockup />
              </motion.div>
            </AnimatePresence>
          </MockupFrame>
        </div>
      </div>
    </div>
  );
}
