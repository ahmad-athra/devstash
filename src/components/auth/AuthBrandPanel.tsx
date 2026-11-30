import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { BrandMark } from '@/components/landing/BrandMark';
import { LandingMotion } from '@/components/landing/effects';
import { AuthCardStack, RotatingHighlight } from './AuthBrandVisual';

// Left side of the auth split layout (lg and up): brand, rotating highlight and the type-card stack
export default function AuthBrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden border-r border-zinc-900 bg-zinc-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div aria-hidden="true" className="landing-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 -left-40 size-[480px] rounded-full bg-blue-600/10 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -bottom-40 size-[480px] rounded-full bg-purple-600/10 blur-[120px]" />

      <div className="relative flex items-center justify-between">
        <BrandMark />
        <Link href="/" className="flex items-center gap-1.5 text-sm text-zinc-500 transition-colors hover:text-zinc-200">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to home
        </Link>
      </div>

      <LandingMotion>
        <div className="relative">
          <AuthCardStack />
          <div className="mx-auto mt-6 max-w-sm">
            <RotatingHighlight />
          </div>
        </div>
      </LandingMotion>

      <p className="relative text-xs text-zinc-600">Free forever plan · No credit card</p>
    </aside>
  );
}
