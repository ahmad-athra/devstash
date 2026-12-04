# Coding Standards

## TypeScript

- Strict mode enabled
- No `any` types - use proper typing or `unknown`
- Define interfaces for all props, API responses, and data models
- Use type inference where obvious, explicit types where helpful

## React

- Functional components only (no class components)
- Use hooks for state and side effects
- Keep components focused - one job per component
- Extract reusable logic into custom hooks

## Next.js

- Server components by default
- Only use `'use client'` when needed (interactivity, hooks, browser APIs)
- Use Server Actions for form submissions and simple mutations
- Use API routes when you need:
  - Webhooks (Stripe, GitHub, etc.)
  - File uploads with progress tracking
  - Long-running operations
  - Specific HTTP status codes or headers
  - Endpoints for future mobile/CLI clients
  - Third-party integrations
- Otherwise, fetch data directly in server components
- Dynamic routes for item/collection pages

## Tailwind CSS v4

**CRITICAL**: We are using Tailwind CSS v4, which uses CSS-based configuration.

- **DO NOT** create `tailwind.config.ts` or `tailwind.config.js` files (those are for v3)
- All theme configuration must be done in CSS using the `@theme` directive in `src/app/globals.css`
- Use CSS custom properties for colors, spacing, etc.
- No JavaScript-based config allowed

Example v4 configuration:

```css
@import "tailwindcss";

@theme {
  --color-primary: oklch(50% 0.2 250);
}
```

## File Organization

- Components: `src/components/[feature]/ComponentName.tsx`
- Pages: `src/app/[route]/page.tsx`
- Server Actions: `src/actions/[feature].ts`
- Types: `src/types/[feature].ts`
- Lib/Utils: `src/lib/[utility].ts`
- Unit tests: next to the file they test, as `[name].test.ts` (e.g. `src/lib/utils.test.ts`)

## Naming

- Components: PascalCase (`ItemCard.tsx`)
- Files: Match component name or kebab-case
- Functions: camelCase
- Constants: SCREAMING_SNAKE_CASE
- Types/Interfaces: PascalCase (no prefix)

## Styling

- Tailwind CSS for all styling
- Use shadcn/ui components where applicable
- No inline styles
- Dark mode first, light mode as option

## Database

- Use Prisma ORM for all database operations
- Always use `prisma migrate dev` for schema changes (not `db push`)
- Run `prisma migrate status` before committing to verify migrations are in sync
- Production deployments must run `prisma migrate deploy` before the app starts

## Data Fetching

- Server components fetch directly with Prisma
- Client components use Server Actions
- Validate all inputs with Zod

## Error Handling

- Use try/catch in Server Actions
- Return `{ success, data, error }` pattern from actions
- Display user-friendly error messages via toast

## Code Quality

- No commented-out code unless specified
- No unused imports or variables
- Keep functions under 50 lines when possible

## Testing

We use [Vitest](https://vitest.dev/) for unit tests (config: `vitest.config.mts`).

- **Scope:** server actions (`src/actions/`) and utilities (`src/lib/`) only. Do **not** write component tests.
- **Location:** put each test next to its source file as `*.test.ts`. Vitest only picks up `src/lib/**/*.test.ts` and `src/actions/**/*.test.ts`.
- **No real services:** mock Prisma (`@/lib/prisma`), NextAuth (`@/auth`), Resend, Upstash and any other network or DB dependency with `vi.mock`. Tests must pass without a `.env` file.
- **Determinism:** use fake timers (`vi.useFakeTimers` / `vi.setSystemTime`) for anything time-based, and `vi.stubEnv` for environment variables.
- **Module-level state:** if a module caches clients at import time (e.g. `rate-limit.ts`), call `vi.resetModules()` and re-import it inside each test.
- **Coverage expectation:** every new or changed server action or utility gets tests for its happy path, edge cases and error handling.
- **Commands:** `pnpm test` (single run) and `pnpm test:watch` (watch mode).

## E2E Tests

We use [Playwright](https://playwright.dev/) (`@playwright/test`, config: `playwright.config.ts`) for end-to-end tests that drive the real app in a browser. CI runs them on every push and pull request (`.github/workflows/ci.yml`).

- **Scope:** critical user flows only (create / edit / delete, auth, navigation users depend on). Logic belongs in Vitest unit tests; layouts belong to `pnpm ui:check`.
- **Location:** `e2e/<flow>.spec.ts`, shared helpers in `e2e/support/`. Sign-in happens once in `e2e/auth.setup.ts` and every spec reuses the saved session.
- **Selectors:** by role and accessible name (`getByRole`, `getByLabel`). No CSS classes or generated ids. If an element has no accessible name, add an `aria-label` to the component.
- **Test data:** unique names per run (e.g. a `Date.now()` suffix), cleaned up in `afterEach` even when a test fails. Never depend on or change seeded demo data.
- **No sleeps:** no `waitForTimeout`; use web-first assertions (`expect(locator).toBeVisible()`).
- **Credentials and database:** `E2E_EMAIL` / `E2E_PASSWORD` from `.env` locally and from GitHub secrets in CI; never in spec files. Never run against production: locally the `development` Neon branch, in CI a dedicated CI branch that is migrated and seeded before the run.
- **Commands:** `pnpm test:e2e` (headless; reuses a running dev server or starts one) and `pnpm test:e2e:ui` (Playwright UI mode). Locally the tests use the installed Edge; set `E2E_BROWSER_CHANNEL` to change it.
