---
name: research
description: Run a research prompt from context/research/<prompt-name>.md and write the resulting documentation.
argument-hint: <prompt-name>
---

## Task

Execute research task: $ARGUMENTS

### Instructions

1. If no argument is provided, stop with: "Usage: /research <prompt-name>"
2. Look for the prompt file at `context/research/$ARGUMENTS.md`
3. If not found, stop with: "Prompt file not found at context/research/$ARGUMENTS.md"
4. Read the prompt file, which should contain:
   - **Output**: Where to write results (e.g., `docs/content-types.md`)
   - **Research**: What to investigate
   - **Include**: Specific details to capture
   - **Sources**: What files/tools to use
5. Execute the research:
   - Read files (Prisma schema, constants, components)
   - Query the database via the Neon MCP server if it is configured (follow the Neon rules in CLAUDE.md: `development` branch only)
   - Search the codebase for patterns
6. Write findings to the specified output location
7. Summarize what was discovered

### Rules

- This command produces DOCUMENTATION only
- Do NOT modify source code files
- Do NOT create branches or commits
- Output goes to `docs/` unless the prompt file says otherwise
- Use Explore subagents for broad codebase exploration if needed
