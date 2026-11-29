---
name: cleanup
description: Clean up project housekeeping tasks (console.logs, unused imports, stale TODOs, orphaned files, env parity). Pass "run" to apply fixes, "check" (default) to only report.
argument-hint: "[check|run]"
disable-model-invocation: true
---

Review the codebase for cleanup tasks:

1. Make sure that the history in `context/current-feature.md` is in order from oldest to newest
2. Find unnecessary `console.log` statements in `src/`
3. Find unused imports
4. Check for stale TODO comments
5. Find orphaned/unused files
6. Check that context files (`context/*.md`) match the actual project state
7. Check if `.env.production` has the same variable NAMES (not values) as `.env`. If something is missing, tell me. Never print secret values.
8. Find `@ts-ignore` comments that might be stale

**Mode: $ARGUMENTS**

If no argument or the argument is "check":

- Only report findings, don't modify anything
- List what WOULD be cleaned up

If the argument is "run" or "fix":

- First, report all findings as numbered items
- Then ask: "Which items would you like me to fix? (enter numbers like 1,3,5 or 'all' or 'none')"
- Wait for the user's response before making any changes
- Only fix the items the user specifies
- Report what you changed
