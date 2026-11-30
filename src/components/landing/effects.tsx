'use client';

import React, { useRef } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

// Sets --<prefix>-x / --<prefix>-y (px) on the element as the pointer moves, at most once per frame
function usePointerVars(xVar: string, yVar: string) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);
  const reduce = useReducedMotion();

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || !ref.current || frame.current !== null) return;
    const { clientX, clientY } = e;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty(xVar, `${clientX - rect.left}px`);
      el.style.setProperty(yVar, `${clientY - rect.top}px`);
    });
  };

  return { ref, onPointerMove };
}

interface WrapperProps {
  className?: string;
  children?: React.ReactNode;
}

// Section background with a radial glow that follows the cursor (static under reduced motion)
export function Spotlight({ className, children }: WrapperProps) {
  const { ref, onPointerMove } = usePointerVars('--spot-x', '--spot-y');
  return (
    <div ref={ref} onPointerMove={onPointerMove} className={cn('relative', className)}>
      <div aria-hidden="true" className="landing-spotlight pointer-events-none absolute inset-0" />
      {children}
    </div>
  );
}

// Card whose border lights up around the cursor
export function GlowCard({ className, children }: WrapperProps) {
  const { ref, onPointerMove } = usePointerVars('--mx', '--my');
  return (
    <div ref={ref} onPointerMove={onPointerMove} className={cn('landing-glow relative', className)}>
      {children}
    </div>
  );
}

interface RevealProps extends WrapperProps {
  delay?: number;
}

// Respect the OS "reduce motion" setting for every motion component below it
export function LandingMotion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

// Fades and lifts content in once when it scrolls into view (movement is skipped under reduced motion)
export function Reveal({ className, children, delay = 0 }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, ease: 'easeOut', delay }}
    >
      {children}
    </motion.div>
  );
}
