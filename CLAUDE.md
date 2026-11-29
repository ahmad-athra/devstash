@AGENTS.md

<!-- BEGIN:neon-rules -->
# Neon MCP Rules

- Always use the `devstash` project (ID: `nameless-glade-18728578`) and `development` branch (ID: `br-weathered-term-ate2wiiz`) when using Neon MCP tools.
- **NEVER** use the `production` branch.
<!-- END:neon-rules -->

# Claude Code Setup

- Skills live in `.claude/skills/` (`/feature`, `/cleanup`, `/research`, `/list-components`); subagents live in `.claude/agents/` (`code-scanner`, `auth-auditor`, `auth-auditor-2`, `unit-tester`).
- `/feature` actions: `load`, `start`, `test`, `review`, `explain`, `complete`. `test` hands off to the `unit-tester` agent.
- `.agents/` and `.gemini/` hold the original Gemini/Antigravity versions. Keep both in sync when changing a skill or agent.
- Never commit `.claude/settings.local.json` or `.mcp.json` if it contains credentials.
