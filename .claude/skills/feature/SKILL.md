---
name: feature
description: Manage the current feature or fix workflow (load a spec, start, test, review, explain, complete) using context/current-feature.md.
argument-hint: "load <spec|description> | load fix <spec|description> | start | test | review | explain | complete"
disable-model-invocation: true
---

# Feature Workflow

Manages the full lifecycle of a feature or a fix from spec to merge.

## Features and Fixes

The same actions handle both kinds of work. Only these steps differ for a fix:

|                | Feature                          | Fix                                         |
| -------------- | -------------------------------- | ------------------------------------------- |
| Spec location  | `context/features/{name}.md`     | `context/fixes/{name}.md`                   |
| Load inline    | `load <description>`             | `load fix <description>`                    |
| Goals          | What success looks like          | One goal per fix: problem → expected result |
| Branch         | `feature/{slug}`                 | `fix/{slug}`                                |
| Tests          | Tests for new/changed logic      | A regression test for each logic bug        |
| Commit type    | `feat:`                          | `fix:`                                      |
| History entry  | `- **Feature Name**: summary`    | `- **Fix: Name**: summary`                  |

A fix spec has one section per fix with **Problem**, **Expected** and **Acceptance criteria** (see `context/fixes/` for examples).

## Working File

`context/current-feature.md` — read it before doing anything.

It has these sections:

- `# Current Feature` - H1 heading, with the feature name appended when active
- `## Status` - Not Started | In Progress | Complete
- `## Type` - Feature | Fix (missing means Feature)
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
