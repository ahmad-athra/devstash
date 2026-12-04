# E2E Testing with Playwright + CI

## Overview

Add end-to-end tests that drive the real app in a browser with `@playwright/test`, and run them, together with the unit tests and build, in a GitHub Actions workflow on every push and pull request. An AI agent writes and maintains the spec files; the pipeline runs them as plain Playwright tests, with no AI in CI.

Start small: one spec for the item create → edit → delete flow (already checked by hand through the Playwright MCP), plus the sign-in setup it needs. More flows are added later, one spec at a time.

## Requirements

### Playwright test setup

- Add `@playwright/test` as a dev dependency (keep `playwright-core`, which `pnpm ui:check` uses).
- `playwright.config.ts` at the repo root:
  - `testDir: "e2e"`, Chromium only
  - `baseURL` from `E2E_BASE_URL`, default `http://localhost:3000`
  - `webServer` starts the app when it isn't already running: `pnpm dev` locally, `pnpm start` (after `pnpm build`) in CI. Reuse an existing server locally
  - `retries: 2` in CI, `0` locally; `workers: 1` in CI (all tests share one demo user)
  - `trace: "on-first-retry"`, screenshot on failure, HTML report in `playwright-report/`
- Scripts: `pnpm test:e2e` (headless run) and `pnpm test:e2e:ui` (Playwright UI mode).
- Add `test-results/`, `playwright-report/` and `e2e/.auth/` to `.gitignore`.
- Vitest must not pick up `e2e/**` (it only includes `src/lib/**` and `src/actions/**` today; keep it that way).

### Auth

- `e2e/auth.setup.ts` signs in once through the real `/sign-in` form and saves the session to `e2e/.auth/user.json` (`storageState`). All other tests reuse it, so the sign-in rate limiter isn't hit on every test.
- Credentials come from `E2E_EMAIL` / `E2E_PASSWORD`, defaulting to the seeded demo user (`demo@devstash.io`). Never hardcode the password in the test files.

### First spec: item CRUD (`e2e/items-crud.spec.ts`)

Mirrors the manual MCP run:

1. On `/dashboard`, click **Add item**, keep type **snippet**, fill title, description, content, language **TypeScript** and one tag, click **Create Item**.
2. Expect the dialog to close, a success toast, and the new title at the top of Recent Items.
3. Open the card. Expect the drawer to show the description, the code, the `TypeScript` label and the tag.
4. Click **Edit item**, change the title, click **Save**. Expect the new title in the drawer header and on the card.
5. Click **Delete item**, confirm **Delete** in the alert dialog. Expect the drawer to close and the item to be gone, also after a page reload.

Rules:

- Find elements by role and accessible name (`getByRole`, `getByLabel`), not CSS classes or generated ids. If an element has no usable accessible name, add an `aria-label` in the component instead of using a brittle selector.
- Each run uses a unique title (e.g. suffix with a timestamp) so runs never collide.
- Clean up: if the test fails after creating the item, delete it in `afterEach` (through the UI, or a small helper that calls the API as the signed-in user).
- No fixed `waitForTimeout` sleeps; use web-first assertions (`expect(...).toBeVisible()`).

### Test database

- E2E tests must never run against production data. CI uses a dedicated Neon branch for tests (e.g. `ci`), branched from `development`, with its connection string stored as a GitHub secret.
- Before the tests, CI runs `pnpm prisma migrate deploy` and `pnpm db:seed` against that branch, so the demo user and system item types exist. The seed is idempotent (`upsert`), so repeat runs are safe.
- Locally, `pnpm test:e2e` runs against whatever `.env` points at (the `development` branch); tests clean up after themselves.

### GitHub Actions workflow (`.github/workflows/ci.yml`)

Runs on pushes to `master` and on pull requests:

1. **unit** job: checkout, set up pnpm + Node (with pnpm cache), `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm test`.
2. **e2e** job (after unit passes):
   - install dependencies, `pnpm exec playwright install --with-deps chromium`
   - `prisma migrate deploy` + `db:seed` against the CI database
   - `pnpm build`, then `pnpm test:e2e` (Playwright starts `pnpm start` itself)
   - upload `playwright-report/` as an artifact when the job fails (keep 7 days)
- Env in CI, from repository secrets: `DATABASE_URL` (CI Neon branch), `AUTH_SECRET`, `E2E_PASSWORD`. Set `REQUIRE_EMAIL_VERIFICATION=false`. Leave Resend, Upstash and GitHub OAuth unset (rate limiting fails open, no emails are sent, GitHub sign-in isn't tested).
- `concurrency` group per branch, cancelling older runs, so two runs never share the test database at once.

### Agent + docs

- New `e2e-tester` agent in `.claude/agents/` and the matching `.agents/agents/` version (Antigravity tool names), model `sonnet` / `flash`. Job: write or update Playwright specs for the flows a feature touches, run `pnpm test:e2e`, report failures. It may use the Playwright MCP to explore a flow before writing the spec, but the output is always a committed spec file.
- `context/coding-standards.md`: add an **E2E Tests** section (location `e2e/*.spec.ts`, role-based selectors, unique test data and cleanup, no sleeps, never against production, scope = critical user flows only; logic stays in Vitest unit tests).
- `context/ai-interaction.md`: in the Test step, run `pnpm test:e2e` for features that change a covered flow.
- Feature workflow `test` action (`.claude/skills/feature/actions/test.md` and the `.agents` / `.gemini` copies): after unit tests, hand off to `e2e-tester` when the feature changes a user flow.
- `CLAUDE.md` "Claude Code Setup": list the new agent.

## Out of scope

- E2E tests for other flows (auth pages, collections, profile, landing page): later features, one spec each.
- Cross-browser (Firefox / WebKit) and mobile viewports: `pnpm ui:check` already covers layouts.
- Visual snapshot testing, deploy steps, GitHub OAuth sign-in.

## Decisions needed before starting

- Create the `ci` Neon branch (from `development`) and add `DATABASE_URL`, `AUTH_SECRET` and `E2E_PASSWORD` as GitHub repository secrets. The project rules let agents use only the `development` branch, so you do this step.

## Acceptance criteria

- `pnpm test:e2e` passes locally against the dev server, and leaves no test items behind.
- The CI workflow passes on a pull request: lint, unit tests, build and the CRUD spec all green.
- Breaking the flow (e.g. renaming the **Add item** button's label) makes the e2e job fail, with the HTML report uploaded.
- `pnpm test` and `pnpm build` still pass; Vitest does not run the e2e files.
