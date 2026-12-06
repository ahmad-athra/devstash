# AI Interaction Guidelines

## Communication

- Be concise and direct
- Explain non-obvious decisions briefly
- Ask before large refactors or architectural changes
- Don't add features not in the project spec
- Never delete files without clarification

## Workflow

This is the common workflow that we will use for every single feature/fix:

1. **Document** - Document the feature in @context/current-feature.md.
2. **Branch** - Create new branch for feature, fix, etc
3. **Implement** - Implement the feature/fix that I create in @context/current-feature.md
4. **Test** - Write or update unit tests for any new or changed server actions and utilities (the feature `test` action, run by the `unit-tester` agent; see Testing in @context/coding-standards.md). Run `pnpm test`, then `pnpm build`, and fix any failures. When the feature adds or changes a user flow, add or update its Playwright spec (the `e2e-tester` agent; see E2E Tests in @context/coding-standards.md) and run `pnpm test:e2e`. Verify UI changes in the browser: with the dev server running, `pnpm ui:check` screenshots the affected pages (and the item drawer) at mobile, tablet and desktop sizes and flags layout problems; fix every `error` it reports
5. **Iterate** - Iterate and change things if needed
6. **Commit** - Only after tests and build pass and everything works
7. **Merge** - Merge to main
8. **Delete Branch** - Push `master`, then delete the branch locally and on `origin`
9. **Review** - Review AI-generated code periodically and on demand.
10. Mark as completed in @context/current-feature.md and add to history

Do NOT commit without permission, and not until `pnpm test` and `pnpm build` both pass. If either fails, fix the issues first.

## Branching

We will create a new branch for every feature/fix. Name branch **feature/[feature]** or **fix/[fix]**, etc. Fix specs live in `context/fixes/` and use the same feature workflow. The `complete` action pushes `master` and deletes the branch (local and `origin`) once merged.

## Commits

- Ask before committing (don't auto-commit)
- Use conventional commit messages (feat:, fix:, chore:, etc.)
- Keep commits focused (one feature/fix per commit)
- Never put "Generated With [AI model name]" in the commit messages

## When Stuck

- If something isn't working after 2-3 attempts, stop and explain the issue
- Don't keep trying random fixes
- Ask for clarification if requirements are unclear

## Code Changes

- Make minimal changes to accomplish the task
- Don't refactor unrelated code unless asked
- Don't add "nice to have" features
- Preserve existing patterns in the codebase

## Code Review

Review AI-generated code periodically, especially for:

- Security (auth checks, input validation)
- Performance (unnecessary re-renders, N+1 queries)
- Logic errors (edge cases)
- Patterns (matches existing codebase?)
