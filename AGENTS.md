<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:Devstash project context -->

# Devstash

A developer knowlodge hub for snippets, prompts, commands, notes, files, images, links, and custom types.

## context files

Read the following to get full context of the project:

- @context/project-overview.md
- @context/coding-standards.md
- @context/ai-interaction.md
- @context/ui-ux-guidelines.md
- @context/current-feature.md
<!-- END:Devstash project context -->

<!-- BEGIN:provider-agnostic-rules -->

# Provider-Agnostic Instructions

This repo is worked on by more than one AI agent (Claude Code and Gemini / Antigravity). Any change to project docs, workflows, skills or agents must work for all of them:

- Put shared rules in `AGENTS.md` or `context/*.md`. `CLAUDE.md` and `GEMINI.md` only import `AGENTS.md` and hold provider-specific settings.
- Write instructions in plain terms: name shell commands (`pnpm test`, `git ...`) and files, not one tool's built-in tool names, slash-command syntax or model names.
- Keep skills and agents in sync: whenever you change something in `.claude/skills/` or `.claude/agents/`, make the same change in `.agents/skills/` / `.agents/agents/` (and `.gemini/commands/` where a command exists), and the other way round.
- Give every agent a specific model instead of `inherit`, picked by how hard its task is, to keep token costs down. Equivalent tiers: Claude `sonnet` = Antigravity `flash` (routine scanning, test writing, most audits); Claude `opus` = Antigravity `pro` (narrow tasks where precision matters most). Use Claude `haiku` only for trivial lookups.
- Antigravity agents (`.agents/agents/`) must use Antigravity tool names (`view_file`, `grep_search`, `list_directory`, `write_to_file`, `replace_file_content`, `run_command`); Gemini CLI names such as `read_file` or `glob` can make the subagent hang.

<!-- END:provider-agnostic-rules -->

<!-- BEGIN:credential-safety-rules -->

# Credential and Configuration Safety

To protect sensitive keys, APIs, and personal data:
- **Never commit `.agents/mcp_config.json`** or any other MCP/local server configuration files containing sensitive credentials to the git repository. Ensure they are listed in `.gitignore`.
- **Never commit `.env` or `.env.production` files**.
- **Avoid exposing API credentials, database URIs, or tokens** (e.g., Neon API keys, Context7 API keys, session secrets) in code commits, prompt instructions, or any tracked config files.

<!-- END:credential-safety-rules -->

