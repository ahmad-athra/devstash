'use client';

import dynamic from 'next/dynamic';
import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LANDING_TYPES } from '@/components/landing/landing-data';
import { cn } from '@/lib/utils';

// The 3D stack loads after the form, only in the browser, so it never delays sign-in
const HeroCardStack = dynamic(() => import('@/components/landing/HeroCardStack'), {
  ssr: false,
  loading: () => <StaticStack />,
});

// Lightweight placeholder while the 3D stack loads (and the look under reduced motion before it does)
function StaticStack() {
  return (
    <div aria-hidden="true" className="mx-auto flex h-[300px] items-center justify-center">
      <div className="relative h-40 w-56">
        {LANDING_TYPES.slice(0, 4).map((t, i) => (
          <div
            key={t.key}
            className="absolute inset-x-0 h-24 rounded-xl border border-zinc-800 bg-zinc-900/90"
            style={{ top: i * 12, transform: `scale(${1 - (3 - i) * 0.04})` }}
          >
            <span className={cn('absolute inset-y-3 left-0 w-[3px] rounded-full', t.dot)} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AuthCardStack() {
  return <HeroCardStack size="sm" />;
}

const HIGHLIGHTS = [
  'Find any snippet in a keystroke with ⌘K.',
  'Seven color-coded item types, one searchable hub.',
  'Group anything into collections, as many as you like.',
  'AI tags, summaries and code explanations on Pro.',
];

// Feature highlight that rotates every few seconds (paused for reduced motion by MotionConfig at the layout)
export function RotatingHighlight() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % HIGHLIGHTS.length), 4000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="relative h-14" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={index}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35 }}
          className="absolute inset-0 text-lg font-medium text-pretty text-zinc-200"
        >
          {HIGHLIGHTS[index]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
