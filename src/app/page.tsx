import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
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

export default async function LandingPage() {
  // Signed-in users go straight to their stash; the landing page is for signed-out visitors
  const session = await auth();
  if (session?.user) redirect('/dashboard');

  return (
    <LandingMotion>
      <div className="min-h-screen overflow-x-clip bg-zinc-950 text-zinc-200">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-blue-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <LandingNavbar />
        <main id="main">
          <Hero />
          <ProblemSolution />
          <FeatureBento />
          <HowItWorksSection />
          <PricingSection />
          <AboutSection />
          <FaqSection />
          <FinalCta />
        </main>
        <LandingFooter />
      </div>
    </LandingMotion>
  );
}
