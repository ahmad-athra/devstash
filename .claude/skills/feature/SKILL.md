---
name: feature
description: Manage the current feature workflow (load a spec, start, test, review, explain, complete) using context/current-feature.md.
argument-hint: "load <spec|description> | start | test | review | explain | complete"
disable-model-invocation: true
---

# Feature Workflow

Manages the full lifecycle of a feature from spec to merge.

## Working File

`context/current-feature.md` — read it before doing anything.

It has these sections:

- `# Current Feature` - H1 heading, with the feature name appended when active
- `## Status` - Not Started | In Progress | Complete
- `## Goals` - Bullet points of what success looks like
- `## Notes` - Additional context, constraints, or details from the spec
- `## History` - Completed features (append only)

## Task

Arguments: `$ARGUMENTS`

The first word is the action; anything after it is the action's parameter. Read the matching blueprint file and follow it exactly:

| Action     | Description                               | Blueprint                                    |
| ---------- | ----------------------------------------- | -------------------------------------------- |
| `load`     | Load a feature spec or inline description | [actions/load.md](actions/load.md)           |
| `start`    | Begin implementation, create branch       | [actions/start.md](actions/start.md)         |
| `test`     | Write and run unit tests for the feature  | [actions/test.md](actions/test.md)           |
| `review`   | Check goals met, code quality             | [actions/review.md](actions/review.md)       |
| `explain`  | Document what changed and why             | [actions/explain.md](actions/explain.md)     |
| `complete` | Commit, push, merge, reset                | [actions/complete.md](actions/complete.md)   |

If no action is provided, explain the available options.
