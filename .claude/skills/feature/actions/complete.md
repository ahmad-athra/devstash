# Complete Action

1. Run a quick final review to make sure everything is complete. `pnpm test` and `pnpm build` must both pass; if either fails, stop and fix it first.
2. Reset `context/current-feature.md`:
   - Change the H1 back to `# Current Feature`
   - Clear the Goals and Notes sections
   - Set Status to "Not Started"
3. Append the completed summary to the very END of the `## History` section (format: `- **Feature Name**: summary`, or `- **Fix: Name**: summary` for a fix). Then remove the `## Type` section or set it back to "Feature".
4. Stage all changes in git (never stage `.env*`, `.agents/mcp_config.json`, or `.claude/settings.local.json`).
5. Commit with a Conventional Commits message based on the work (`feat:` for a feature, `fix:` for a fix; `refactor:` or `chore:` where they fit better).
6. Push the branch to `origin`.
7. Merge it into `master`.
8. Switch back to the `master` branch.
9. Push `master` to `origin` (`git push origin master`).
10. Delete the feature / fix branch locally (`git branch -d <branch>`) and on `origin` (`git push origin --delete <branch>`).
