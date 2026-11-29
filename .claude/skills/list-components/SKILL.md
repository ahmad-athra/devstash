---
name: list-components
description: List React component files in src/components, optionally scoped to a subdirectory.
argument-hint: "[subdirectory]"
---

# Task

List all React component files (.tsx, .ts, .jsx, .js) in `src/components/`.

Subdirectory argument: "$ARGUMENTS"

If a subdirectory is given, only list files in that subdirectory of `src/components/`.

# Output Format

1. Numbered list of files with relative paths
2. A brief one-line description of each component (infer from the filename)
3. A summary count at the end

If no files are found or the folder doesn't exist, say "No components found."
