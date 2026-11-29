# Load Action

1. Look at the parameter after "load":
   - If it looks like a filename (single word, no spaces): look for `context/features/{name}.md` (add `.md` if missing), or a local file matching that name.
   - If it's multiple words: use it directly as an inline feature description and generate goals from it.
   - If empty: stop with the error "load requires a spec filename or feature description."

2. Update `context/current-feature.md`:
   - Update the H1 heading to include the feature name (e.g., `# Current Feature: Add Navbar`)
   - Write goals as bullet points under `## Goals`
   - Write any additional notes/context under `## Notes`
   - Set Status to "Not Started"
   - Do not touch `## History`

3. Confirm the spec is loaded and show the feature summary to the user.
