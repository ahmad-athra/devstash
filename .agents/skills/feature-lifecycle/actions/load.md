# Load Action

1. Read `context/current-feature.md`. If Status is "In Progress", stop and ask the user whether to replace the work in progress; do not overwrite it without a yes.

2. Look at the parameter after "load" in {{args}}:
   - If it starts with the word `fix`, the work is a **fix**; use the rest of the parameter as below.
   - If it looks like a filename (single word, no spaces): look for `context/features/{name}.md`, then `context/fixes/{name}.md` (add `.md` if missing), or a local file matching that name. A spec found in `context/fixes/`, or whose H1 starts with `Fix:`, is a **fix**.
   - If it's multiple words: use it directly as an inline description and generate goals from it.
   - If empty: stop with the error "load requires a spec filename or feature description."

3. Update `context/current-feature.md`:
   - Update the H1 heading to include the name (e.g., `# Current Feature: Add Navbar`, or `# Current Feature: Fix: Drawer Glass Backdrop` for a fix)
   - Set `## Type` to "Feature" or "Fix" (add the section under Status if it is missing)
   - Write goals as bullet points under `## Goals`. For a fix, write one goal per fix stating the problem and the expected result, and keep its acceptance criteria
   - Write any additional notes/context under `## Notes`, including the spec file path
   - Set Status to "Not Started"
   - Do not touch `## History`

4. Confirm the spec is loaded and show the summary (type, goals) to the user.
