import type { Metadata } from 'next';
import { auth } from '@/auth';
import LandingNavbar from '@/components/landing/LandingNavbar';
import Hero from '@/components/landing/Hero';
import ProblemSolution from '@/components/landing/ProblemSolution';
import FeatureBento from '@/components/landing/FeatureBento';
import { LandingMotion } from '@/components/landing/effects';
import {
  HowItWorksSection,
  PricingSection,
  AboutSection,
  FaqSection,
  FinalCta,
  LandingFooter,
} from '@/components/landing/LandingSections';

const TITLE = 'DevStash: your developer brain, organized';
const DESCRIPTION =
  'Snippets, prompts, commands, notes, links and files in one fast, searchable, AI-powered hub. Free forever plan, no credit card.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    siteName: 'DevStash',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

function initialsOf(name?: string | null, email?: string | null): string | undefined {
  const source = name?.trim() || email?.trim();
  if (!source) return undefined;
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || undefined;
}

export default async function LandingPage() {
  const session = await auth();
  const isSignedIn = Boolean(session?.user);

  return (
    <LandingMotion>
      <div className="min-h-screen overflow-x-clip bg-zinc-950 text-zinc-200">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-blue-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <LandingNavbar isSignedIn={isSignedIn} userInitials={initialsOf(session?.user?.name, session?.user?.email)} />
        <main id="main">
          <Hero isSignedIn={isSignedIn} />
          <ProblemSolution />
          <FeatureBento />
          <HowItWorksSection />
          <PricingSection />
          <AboutSection />
          <FaqSection />
          <FinalCta isSignedIn={isSignedIn} />
        </main>
        <LandingFooter />
      </div>
    </LandingMotion>
  );
}
