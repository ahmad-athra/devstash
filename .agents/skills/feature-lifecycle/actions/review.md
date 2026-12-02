# Review Action

1. Read `context/current-feature.md` to understand the target goals.
2. Review all code changes made in the workspace for this feature.
3. Run `pnpm test` and `pnpm build`, and report any failures.
4. Check for:
   - ✅ Goals met (for a fix: every acceptance criterion in the spec holds)
   - ❌ Goals missing or incomplete
   - 🔁 For a fix: the original problem no longer happens and nothing around it regressed
   - ⚠️ Code quality issues or bugs
   - 🧪 Missing unit tests for new or changed server actions and utilities
   - 🚫 Scope creep (code beyond goals)
5. Final verdict: State clearly whether it is "Ready to complete" or "Needs changes".
