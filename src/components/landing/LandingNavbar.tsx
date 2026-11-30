'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, ArrowRight } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { BrandMark } from './BrandMark';

export const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#about', label: 'About' },
  { href: '#faq', label: 'FAQ' },
];

interface LandingNavbarProps {
  isSignedIn: boolean;
  userInitials?: string;
}

const PRIMARY_BTN =
  'inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition-colors hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400';
const GHOST_BTN =
  'inline-flex items-center justify-center rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500';

function AuthActions({ isSignedIn, userInitials, stacked = false }: LandingNavbarProps & { stacked?: boolean }) {
  if (isSignedIn) {
    return (
      <div className={cn('flex items-center gap-2.5', stacked && 'flex-col items-stretch')}>
        <Link href="/dashboard" className={PRIMARY_BTN}>
          Open dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        {userInitials && !stacked && (
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-full bg-linear-to-br from-blue-600 to-purple-600 text-xs font-bold text-white"
          >
            {userInitials}
          </span>
        )}
      </div>
    );
  }
  return (
    <div className={cn('flex items-center gap-2', stacked && 'flex-col items-stretch')}>
      <Link href="/sign-in" className={GHOST_BTN}>
        Sign in
      </Link>
      <Link href="/register" className={PRIMARY_BTN}>
        Get started
      </Link>
    </div>
  );
}

export default function LandingNavbar(props: LandingNavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The open menu locks page scroll, so close it first and scroll once it has closed
  const goToSection = (e: React.MouseEvent<HTMLAnchorElement>, hash: string) => {
    e.preventDefault();
    setMenuOpen(false);
    window.setTimeout(() => {
      document.querySelector(hash)?.scrollIntoView();
      history.replaceState(null, '', hash);
    }, 320);
  };

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300',
        scrolled ? 'border-zinc-800/80 bg-zinc-950/70 backdrop-blur-md' : 'border-transparent bg-transparent'
      )}
    >
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandMark />

        <ul className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="rounded-md px-3 py-2 text-sm text-zinc-400 transition-colors hover:text-white">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden md:block">
          <AuthActions {...props} />
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          title="Menu"
          className="inline-flex size-10 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800/60 md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      </nav>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="w-full border-zinc-800 bg-zinc-950 p-6 text-zinc-200 sm:max-w-sm">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
          <BrandMark />
          <ul className="mt-8 space-y-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={(e) => goToSection(e, link.href)}
                  className="block rounded-lg px-3 py-3 text-base text-zinc-300 hover:bg-zinc-900 hover:text-white"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <AuthActions {...props} stacked />
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
