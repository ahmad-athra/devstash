# Test Action

Hand this action to the `unit-tester` agent (`.claude/agents/unit-tester.md` / `.agents/agents/unit-tester.md`) when the tool supports agents; otherwise follow the steps below directly.

1. Read `context/current-feature.md` to understand what was implemented.
2. Identify server actions (`src/actions/`) and utility functions (`src/lib/`) added or modified for this feature (`git diff master --name-status`, plus untracked files from `git status`).
3. Check whether tests already exist for these functions (`*.test.ts` next to the source file).
4. For functions with testable logic and no tests, write unit tests following the Testing section of `context/coding-standards.md`:
   - Use Vitest
   - Server actions and utilities only, never components
   - Cover the happy path, edge cases and error cases
   - Mock Prisma, NextAuth, Resend, Upstash and other external services
   - Don't write tests just to have them; use your judgement
5. Run `pnpm test` and make sure all tests pass. If a test exposes a real bug in the source, report it instead of changing the test to match the bug.
6. For a fix: when the bug was in a server action or utility, add a regression test that fails without the fix and passes with it. UI-only and routing fixes need no unit test; say so and point to the `pnpm ui:check` / manual check instead.
7. If the feature adds or changes a user flow (something a user clicks through), hand off to the `e2e-tester` agent (`.claude/agents/e2e-tester.md` / `.agents/agents/e2e-tester.md`), or follow its steps directly: add or update the flow's Playwright spec in `e2e/` and run `pnpm test:e2e` (see E2E Tests in `context/coding-standards.md`). Skip this for changes with no user-facing flow.
8. Report which feature functions are now covered, which were skipped and why, which e2e flows were added or updated, and the test run results.
