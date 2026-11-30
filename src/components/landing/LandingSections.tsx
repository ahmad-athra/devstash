import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { getTierLimits } from '@/lib/db/tierLimits';
import { Reveal } from './effects';
import { SectionHeading } from './SectionHeading';
import HowItWorks from './HowItWorks';
import CommandPaletteDemo from './CommandPaletteDemo';
import PricingPlans from './PricingPlans';
import { BrandMark } from './BrandMark';
import { FAQS } from './landing-data';

export function HowItWorksSection() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="border-y border-zinc-900 bg-zinc-950/60">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <Reveal>
          <SectionHeading
            id="how-title"
            eyebrow="How it works"
            title="Save it once. Find it in a second."
            description="Three steps, no setup. Your stash grows with you."
          />
        </Reveal>
        <div className="mt-16">
          <HowItWorks />
        </div>

        <div className="mt-24">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <h3 className="text-2xl font-bold text-white">Try it right here</h3>
              <p className="mt-2 text-sm text-zinc-400">
                A live playground with demo items. Type, use <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1 font-mono text-xs">↑</kbd>{' '}
                <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1 font-mono text-xs">↓</kbd> and{' '}
                <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1 font-mono text-xs">Enter</kbd>. Nothing is saved.
              </p>
            </div>
          </Reveal>
          <div className="mx-auto mt-8 max-w-4xl">
            <CommandPaletteDemo />
          </div>
        </div>
      </div>
    </section>
  );
}

export async function PricingSection() {
  const limits = await getTierLimits();
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal>
        <SectionHeading
          id="pricing-title"
          eyebrow="Pricing"
          title="Start free. Upgrade when your stash outgrows it."
          description="No credit card for the Free plan. Cancel Pro anytime."
        />
      </Reveal>
      <PricingPlans limits={limits} />
    </section>
  );
}

const STACK = ['Next.js', 'React', 'TypeScript', 'Prisma', 'Neon', 'Tailwind CSS', 'OpenAI'];

export function AboutSection() {
  return (
    <section id="about" aria-labelledby="about-title" className="border-y border-zinc-900 bg-zinc-950/60">
      <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
        <Reveal>
          <SectionHeading
            id="about-title"
            eyebrow="About"
            title="Built by developers who got tired of losing snippets."
          />
          <p className="mx-auto mt-6 max-w-2xl text-base text-pretty text-zinc-400">
            Our mission is simple: the code, prompts and commands you rely on should be one keystroke away, not buried in
            a chat log from last month. DevStash is the tool we wanted for ourselves: fast, keyboard-first, and honest
            about what it does with your data.
          </p>
        </Reveal>
        <ul aria-label="Built with" className="mt-12 flex flex-wrap items-center justify-center gap-2.5">
          {STACK.map((name) => (
            <li
              key={name}
              className="rounded-lg border border-zinc-800 px-3.5 py-2 font-mono text-sm text-zinc-500 grayscale transition-colors hover:border-zinc-600 hover:text-zinc-100"
            >
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal>
        <SectionHeading id="faq-title" eyebrow="FAQ" title="Questions, answered." />
      </Reveal>
      <div className="mt-12 divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/30">
        {FAQS.map((faq) => (
          <details key={faq.q} className="group px-5 py-1 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-sm font-medium text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 rounded-md">
              {faq.q}
              <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="pb-4 text-sm leading-relaxed text-zinc-400">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function FinalCta({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <section aria-labelledby="cta-title" className="px-4 pb-20 sm:px-6 sm:pb-28">
      <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-zinc-800 bg-linear-to-br from-blue-950/60 via-zinc-950 to-purple-950/50 px-6 py-14 text-center sm:px-12 sm:py-20">
        <div aria-hidden="true" className="landing-dots pointer-events-none absolute inset-0 opacity-60" />
        <h2 id="cta-title" className="relative text-3xl font-bold tracking-tight text-balance text-white sm:text-4xl">
          Stop losing your best code.
        </h2>
        <p className="relative mx-auto mt-4 max-w-xl text-zinc-400">Set up your stash in under a minute. Free forever, no credit card.</p>
        <Link
          href={isSignedIn ? '/dashboard' : '/register'}
          className="relative mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          {isSignedIn ? 'Open dashboard' : 'Get started free'}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Reveal>
    </section>
  );
}

const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'How it works', href: '#how-it-works' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'FAQ', href: '#faq' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Sign in', href: '/sign-in' },
      { label: 'Create account', href: '/register' },
      { label: 'Forgot password', href: '/forgot-password' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy (coming soon)', href: null },
      { label: 'Terms (coming soon)', href: null },
    ],
  },
];

export function LandingFooter() {
  return (
    <footer className="border-t border-zinc-900">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <BrandMark />
          <p className="mt-4 max-w-xs text-sm text-zinc-500">One fast, searchable, AI-enhanced hub for all developer knowledge.</p>
        </div>
        {FOOTER_COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3 className="text-sm font-semibold text-zinc-200">{col.title}</h3>
            <ul className="mt-3 space-y-1 text-sm">
              {col.links.map((link) => (
                <li key={link.label}>
                  {link.href ? (
                    <Link href={link.href} className="inline-block py-1 text-zinc-500 transition-colors hover:text-zinc-200">
                      {link.label}
                    </Link>
                  ) : (
                    <span className="text-zinc-600">{link.label}</span>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-zinc-900">
        <p className="mx-auto max-w-6xl px-4 py-6 text-xs text-zinc-600 sm:px-6">© {new Date().getFullYear()} DevStash. All rights reserved.</p>
      </div>
    </footer>
  );
}
