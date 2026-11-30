'use client';

import React, { useRef, useState } from 'react';
import { MotionConfig, motion, useInView, useReducedMotion, useSpring } from 'motion/react';
import { FolderOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LANDING_TYPES, DEMO_ITEMS, TYPE_BY_KEY, type LandingTypeKey } from './landing-data';

// One card per system type, using the first demo item of that type
const CARDS = LANDING_TYPES.map((type) => {
  const item = DEMO_ITEMS.find((d) => d.type === type.key)!;
  return { type: type.key, title: item.title, preview: item.content.split('\n')[0], tags: item.tags };
});

// Scattered 3D positions (x, y px; rotate deg; z px), back to front
const SCATTERED = [
  { x: -118, y: -96, rotate: -9, z: -90 },
  { x: 112, y: -112, rotate: 8, z: -60 },
  { x: -138, y: 46, rotate: 6, z: -40 },
  { x: 128, y: 34, rotate: -7, z: -20 },
  { x: -18, y: -150, rotate: 3, z: -110 },
  { x: 34, y: 128, rotate: -4, z: 10 },
  { x: 0, y: -8, rotate: 0, z: 50 },
];

interface HeroCardStackProps {
  size?: 'lg' | 'sm';
  className?: string;
}

function StackCard({ type, title, preview, tags }: (typeof CARDS)[number]) {
  const t = TYPE_BY_KEY[type as LandingTypeKey];
  const Icon = t.icon;
  return (
    <div className="relative w-56 rounded-xl border border-zinc-800 bg-zinc-900/95 p-3 pl-4 shadow-2xl shadow-black/60 backdrop-blur">
      <div className="flex items-center gap-2">
        <span className={cn('flex size-6 items-center justify-center rounded-md', t.bg, t.text)}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="truncate text-xs font-semibold text-zinc-100">{title}</span>
      </div>
      <p className="mt-2 truncate rounded-md border border-zinc-800/80 bg-zinc-950/70 px-2 py-1.5 font-mono text-[10px] text-zinc-400">
        {preview}
      </p>
      <div className="mt-2 flex gap-1">
        {tags.slice(0, 2).map((tag) => (
          <span key={tag} className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[9px] text-zinc-400">
            #{tag}
          </span>
        ))}
      </div>
      {/* left accent in the type color */}
      <span aria-hidden="true" className={cn('absolute inset-y-2 left-0 w-[3px] rounded-full', t.dot)} />
    </div>
  );
}

// Decorative stack of typed item cards: tilts toward the cursor and snaps into a collection on hover
export default function HeroCardStack({ size = 'lg', className }: HeroCardStackProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: '-10% 0px' });
  const reduce = useReducedMotion();
  const [grouped, setGrouped] = useState(false);
  const rotateX = useSpring(0, { stiffness: 120, damping: 18 });
  const rotateY = useSpring(0, { stiffness: 120, damping: 18 });

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - rect.left) / rect.width - 0.5;
    const dy = (e.clientY - rect.top) / rect.height - 0.5;
    rotateY.set(dx * 18);
    rotateX.set(-dy * 14);
  };

  const onPointerLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    setGrouped(false);
  };

  const float = inView && !reduce && !grouped;

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={ref}
        aria-hidden="true"
        onPointerMove={onPointerMove}
        onPointerEnter={() => setGrouped(true)}
        onPointerLeave={onPointerLeave}
        className={cn(
          'relative mx-auto flex items-center justify-center [perspective:1200px]',
          size === 'lg' ? 'h-[300px] w-full max-w-[460px] min-[420px]:h-[340px] sm:h-[420px]' : 'h-[300px] w-full max-w-[380px]',
          className
        )}
      >
        <motion.div
          className={cn(
            'relative flex items-center justify-center [transform-style:preserve-3d]',
            size === 'lg' ? 'scale-[0.62] min-[420px]:scale-75 sm:scale-100' : 'scale-[0.8]'
          )}
          style={{ rotateX, rotateY }}
        >
          {/* Collection label shown when the cards snap together */}
          <motion.div
            initial={false}
            animate={{ opacity: grouped ? 1 : 0, y: grouped ? -118 : -96 }}
            transition={{ duration: 0.35 }}
            className="absolute flex items-center gap-2 whitespace-nowrap rounded-lg border border-zinc-700/80 bg-zinc-900/90 px-3 py-1.5 text-xs font-medium text-zinc-200 shadow-lg [transform:translateZ(80px)]"
          >
            <FolderOpen className="h-3.5 w-3.5 text-snippet" />
            Frontend Stash · {CARDS.length} items
          </motion.div>

          {CARDS.map((card, i) => {
            const pos = SCATTERED[i];
            const target = grouped
              ? { x: 0, y: (CARDS.length - 1 - i) * -9 + 18, rotate: 0, z: i * 8 }
              : { x: pos.x, y: float ? [pos.y, pos.y - 8, pos.y] : pos.y, rotate: pos.rotate, z: pos.z };
            return (
              <motion.div
                key={card.type}
                className="absolute"
                initial={false}
                animate={target}
                transition={{
                  default: { type: 'spring', stiffness: 140, damping: 18, delay: grouped ? i * 0.03 : 0 },
                  y: float
                    ? { duration: 5 + (i % 3), repeat: Infinity, ease: 'easeInOut', delay: i * 0.4 }
                    : { type: 'spring', stiffness: 140, damping: 18 },
                }}
              >
                <StackCard {...card} />
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </MotionConfig>
  );
}
