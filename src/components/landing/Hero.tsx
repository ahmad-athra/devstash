import Link from 'next/link';
import { ArrowRight, Check, PlayCircle } from 'lucide-react';
import { Spotlight } from './effects';
import HeroCardStack from './HeroCardStack';
import { LANDING_TYPES } from './landing-data';
import { cn } from '@/lib/utils';

const TRUST = ['Free forever plan', 'No credit card', 'Open source stack'];

interface HeroProps {
  isSignedIn: boolean;
}

export default function Hero({ isSignedIn }: HeroProps) {
  return (
    <Spotlight className="overflow-hidden">
      <div aria-hidden="true" className="landing-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />

      <section
        aria-labelledby="hero-title"
        className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pt-28 pb-16 sm:px-6 sm:pt-36 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pb-24"
      >
        <div className="text-center lg:text-left">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-xs text-zinc-400 lg:mx-0">
            <span className="flex -space-x-1" aria-hidden="true">
              {LANDING_TYPES.slice(0, 5).map((t) => (
                <span key={t.key} className={cn('size-2.5 rounded-full ring-2 ring-zinc-900', t.dot)} />
              ))}
            </span>
            7 item types · one searchable hub
          </p>

          <h1
            id="hero-title"
            className="mt-6 text-4xl font-extrabold tracking-tight text-balance text-white sm:text-5xl lg:text-6xl"
          >
            Your developer brain,{' '}
            <span className="bg-linear-to-r from-blue-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
              organized.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base text-pretty text-zinc-400 sm:text-lg lg:mx-0">
            Snippets, prompts, commands, notes, links and files in one fast, searchable, AI-powered hub.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
            <Link
              href={isSignedIn ? '/dashboard' : '/register'}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-colors hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 sm:w-auto"
            >
              {isSignedIn ? 'Open dashboard' : 'Get started free'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 px-5 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 sm:w-auto"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              See how it works
            </a>
          </div>

          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-zinc-500 lg:justify-start">
            {TRUST.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-link" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <HeroCardStack />
      </section>
    </Spotlight>
  );
}
