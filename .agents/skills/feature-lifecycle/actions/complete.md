# Complete Action

1. Run a swift final review to ensure everything is complete. `pnpm test` and `pnpm build` must both pass; if either fails, stop and fix it first.
2. Reset `context/current-feature.md`:
   - Change H1 back to `# Current Feature`
   - Clear Goals and Notes sections
   - Set Status to "Not Started"
3. Append the completed feature summary to the absolute END of the ## History section.

4. Stage all changes in git.
5. Commit with a descriptive message based on the feature.
6. Push the branch to `origin`.
7. Merge into `master`.
8. Switch back to the `master` branch.
