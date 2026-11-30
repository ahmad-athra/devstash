import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import AuthBrandPanel from '@/components/auth/AuthBrandPanel';
import { BrandMark } from '@/components/landing/BrandMark';

// Split layout: brand panel on the left (lg+), the existing auth forms on the right.
// Server Component; only the animated pieces inside the brand panel run on the client.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-zinc-950 lg:grid-cols-[1.1fr_1fr]">
      <AuthBrandPanel />

      <div className="relative flex flex-col overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(59,130,246,0.08),transparent)]" />

        {/* Small screens: compact header in place of the brand panel */}
        <header className="relative flex items-center justify-between px-4 py-4 sm:px-6 lg:hidden">
          <BrandMark />
          <Link href="/" className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm text-zinc-500 hover:text-zinc-200">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to home
          </Link>
        </header>

        <main className="relative flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
          <div className="auth-surface w-full max-w-md rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-6 shadow-2xl shadow-black/60 backdrop-blur-md sm:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
