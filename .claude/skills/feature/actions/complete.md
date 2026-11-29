# Complete Action

1. Run a quick final review to make sure everything is complete. `pnpm test` and `pnpm build` must both pass; if either fails, stop and fix it first.
2. Reset `context/current-feature.md`:
   - Change the H1 back to `# Current Feature`
   - Clear the Goals and Notes sections
   - Set Status to "Not Started"
3. Append the completed feature summary to the very END of the `## History` section (format: `- **Feature Name**: summary`).
4. Stage all changes in git (never stage `.env*`, `.agents/mcp_config.json`, or `.claude/settings.local.json`).
5. Commit with a Conventional Commits message based on the feature (`feat:`, `fix:`, `refactor:`, `chore:`).
6. Push the feature branch to `origin`.
7. Merge it into `master`.
8. Switch back to the `master` branch.
