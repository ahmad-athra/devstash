# Landing Page & Auth Refresh

## Overview

DevStash has no public face today: `/` redirects straight to `/dashboard`, and visitors who aren't signed in land on a plain centered sign-in card. This feature adds a **public marketing landing page at `/`** that explains what DevStash is, why it exists, what it costs and who builds it. It also **redesigns the auth pages** (sign-in, register, forgot/reset password, verify) so they share the landing page's look.

The style follows current developer-tool sites (Linear, Raycast, Vercel, Supabase, Warp): dark first, subtle motion, a 3D hero, a bento feature grid, real product UI instead of stock art, and a "show, don't tell" interactive demo.

## Goals

1. A first-time visitor understands **what** DevStash is and **why** they'd use it within 5 seconds of the hero.
2. A visitor can compare **Free vs Pro** and start signing up in one click.
3. The auth pages feel like part of the same product, not a separate form.
4. It stays fast: animations and 3D never block the first paint or the sign-in form.

## Routes

| Route | Change |
| --- | --- |
| `/` | New public landing page (Server Component). Stop redirecting to `/dashboard`. Signed-in users see "Open dashboard" instead of "Sign in" / "Get started". |
| `/sign-in`, `/register`, `/forgot-password`, `/reset-password`, `/verify` | New split layout (see Auth Pages). Form logic is unchanged. |
| `/pricing` (optional) | Anchor to the landing page section (`/#pricing`) unless we decide we need a separate page. |

`src/proxy.ts` matcher stays the same, since `/` is already public.

## Landing Page Sections

In order, top to bottom:

### 1. Sticky Navbar
- Logo (left), anchor links: Features · How it works · Pricing · About · FAQ.
- Right side: "Sign in" (ghost) + "Get started" (primary). When signed in, show "Open dashboard" + the avatar.
- Transparent at the top, then a blurred translucent background (`backdrop-blur`) with a bottom border after scrolling.
- Mobile: hamburger opens a full-width sheet (reuse shadcn `Sheet`).

### 2. Hero, with 3D
- Headline and subline, for example: **"Your developer brain, organized."** / "Snippets, prompts, commands, notes, links and files in one fast, searchable, AI-powered hub."
- Two CTAs: "Get started free" → `/register`, "See how it works" → scrolls to the demo.
- **3D visual (suggestion):** a floating, slowly rotating stack of 3D item cards, one per system type, each tinted with its type color (`--color-snippet`, `--color-prompt`, …). The cards tilt toward the cursor (parallax) and snap into a "collection" when hovered. This shows the core concept (typed items grouped into collections) using the brand colors.
- Background: animated grid/dot pattern with a soft radial glow that follows the cursor (spotlight effect).
- Small "trust" row under the CTAs: "Free forever plan · No credit card · Open source stack".

### 3. Problem → Solution ("Why DevStash")
- Left: a "scattered" animation where icons for VS Code, browser bookmarks, chat logs, `.txt` files and Gists drift apart. On scroll, they fly together into one DevStash card.
- Copy comes from the Problem Statement table in `project-overview.md` (context switching, lost knowledge).

### 4. Feature Bento Grid
Asymmetric bento layout (2–3 columns on desktop, 1 on mobile). Each tile has a small live or animated preview, not just an icon:
- **7 item types:** type-colored chips cycling.
- **Instant search / ⌘K:** a mini command palette typing a query and filtering results.
- **Collections:** cards regrouping.
- **Syntax highlighting:** a code block with Prism, using the same styling as the drawer.
- **AI features (Pro):** auto-tag chips appearing one by one, then "Explain this code" streaming text.
- **Favorites & pins**, **Markdown editor**, **File & image uploads (Pro)**, **Dark mode**.
- Tiles get a subtle border-glow on hover that follows the cursor.

### 5. Interactive Demo ("How it works")
- A 3-step strip: **Save → Organize → Find**, with a scroll-driven (sticky) product mockup that changes per step.
- Suggestion: a real, non-persistent **⌘K playground** with a small in-memory set of demo items. Visitors type and see filtering and type colors live. It's the strongest "show, don't tell" moment for developers.

### 6. Pricing
- Monthly / Yearly toggle (yearly shows "Save 25%": $72 vs $96).
- Two cards: **Free** and **Pro** ($8/mo or $72/yr). Pro is highlighted with an animated gradient border.
- Limits come from the database (`SystemTierLimit` via a `lib/db` helper), so the page matches the profile page. `-1` renders as "Unlimited". Prices come from a shared `PRO_PRICING` constant.
- A feature comparison list with check/X icons (icon + text, never color alone).
- CTAs: Free → `/register`. Pro → `/register?plan=pro` (Stripe isn't built yet; just carry the intent).

### 7. About Us
- Short mission statement ("built by developers who got tired of losing snippets").
- Optional: maker card(s) with avatar, role, GitHub link. **No made-up testimonials or user counts.** Leave that out until it's real.
- Tech-stack strip (Next.js, React, Prisma, Neon, Tailwind, OpenAI) as monochrome logos that light up on hover.

### 8. FAQ
- Accordion (shadcn), for example: Is there a free plan? What counts as an item? Can I export my data? Is my data private? What AI model is used?

### 9. Final CTA + Footer
- Full-width CTA band: "Stop losing your best code." + "Get started free".
- Footer: logo, short tagline, link columns (Product, Resources, Legal placeholder), GitHub link, © year.

## Auth Pages

Replace the centered card in `src/app/(auth)/layout.tsx` with a **split screen**:

- **Left (≥ `lg`):** brand panel. Logo, a rotating quote/feature highlight, and a smaller version of the 3D type-card stack (or a static/CSS fallback). It links back to `/`.
- **Right:** the existing form components (`SignInForm`, `RegisterForm`, …) on a clean surface. Logic, validation, rate limiting and toasts are unchanged.
- Below `lg`: brand panel hidden, with a compact logo header and a "← Back to home" link.
- Subtle polish: input focus glow, animated "Continue with GitHub" button, password-strength meter on register (client-side only, no rule changes), smooth fade between sign-in ↔ register.
- Remove `'use client'` from the auth layout if possible. Only the animated pieces need to be client components.

## Tech Suggestions (open for discussion)

| Need | Recommendation | Why |
| --- | --- | --- |
| Animations | **`motion`** (Framer Motion) | Scroll-linked and in-view animations, layout transitions, React 19 support. |
| 3D hero | **CSS 3D transforms + `motion`** first. Optional upgrade: **React Three Fiber + drei**, lazy-loaded. | CSS 3D costs nothing extra and works for tilted cards. R3F adds roughly 150KB+, so load it only on desktop, after idle, via `next/dynamic` with `ssr: false`. |
| Cursor spotlight / border glow | Plain CSS variables updated on `pointermove` | No library needed. |
| Smooth scroll | Native `scroll-behavior: smooth` (skip Lenis for now) | Fewer dependencies. |
| Icons / logos | `lucide-react` (already installed) + inline SVG for tech logos | Already in the stack. |

Animation rules:
- Respect `prefers-reduced-motion`: disable 3D rotation, parallax and auto-cycling, and show static frames.
- Animate only `transform` and `opacity`. No layout thrash.
- 3D and heavy demos must not delay LCP. The hero text and CTAs render server-side and come first.
- Pause offscreen animations (IntersectionObserver / `motion`'s `useInView`).

## Design Rules

- Follow `context/ui-ux-guidelines.md`: type colors from CSS tokens (no hardcoded hex), icon buttons with `aria-label` + `title`, 32px touch targets, visible focus rings.
- Dark by default, and the landing page must still look right in light mode.
- Works from 360px. No horizontal scroll (watch out for 3D elements and wide bento tiles).
- Reuse `ItemCard`-style visuals in the mockups so the marketing site shows the real product.

## SEO & Metadata

- `metadata` export on `/`: title, description, Open Graph and Twitter card.
- Generated OG image (`opengraph-image.tsx`) using the brand gradient + type colors.
- Semantic headings (one `h1`), and section `id`s for anchor links.

## Component Structure (proposed)

```
src/app/page.tsx                        # Landing (Server Component), composes sections
src/components/landing/
  LandingNavbar.tsx
  Hero.tsx
  HeroCardStack.tsx                     # 'use client' – 3D tilt cards
  ProblemSolution.tsx
  FeatureBento.tsx
  CommandPaletteDemo.tsx                # 'use client' – in-memory ⌘K playground
  HowItWorks.tsx
  Pricing.tsx                           # server: fetches tier limits
  PricingToggle.tsx                     # 'use client'
  About.tsx
  Faq.tsx
  FinalCta.tsx
  LandingFooter.tsx
src/components/auth/AuthBrandPanel.tsx
src/lib/db/tierLimits.ts                # reuse or extract from profile page if one exists
src/lib/pricing.ts                      # PRO_PRICING + yearly savings helper
```

## Testing

- Unit tests (Vitest) for the new utilities only: the pricing/savings helper and the tier-limit formatter ("Unlimited" for `-1`), plus the tier-limit DB helper with Prisma mocked.
- `pnpm ui:check --pages "" ,sign-in,register` at mobile / tablet / desktop. Fix all errors (overflow from 3D/bento is the main risk).
- Manual checks: reduced-motion mode, signed-in vs signed-out navbar, Lighthouse performance ≥ 90 on `/`.

## Out of Scope

- Stripe checkout (pricing CTAs only route to register).
- Blog, docs, changelog pages.
- Real testimonials, user counts, analytics.
- Changes to auth logic, validation or rate limits.

## Open Questions

1. **3D depth:** CSS-only 3D (light, recommended to start) or a real WebGL scene with React Three Fiber?
2. **Signed-in users on `/`:** show the landing page with "Open dashboard" (recommended), or keep redirecting to `/dashboard`?
3. **About us content:** a solo maker card, a team, or a mission statement only?
4. **Interactive ⌘K demo:** include it in this feature or move it to a follow-up?
5. **Pricing page:** landing section only, or also a standalone `/pricing` route?
