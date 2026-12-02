---
name: feature
description: Manage current feature or fix workflow - load, start, review, explain, test or complete
argument-hint: load|load fix|start|test|review|explain|complete
user-invocable: true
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

@context/current-feature.md

### File Structure

current-feature.md has these sections:

- `# Current Feature` - H1 heading with feature name when active
- `## Status` - Not Started | In Progress | Complete
- `## Type` - Feature | Fix (missing means Feature)
- `## Goals` - Bullet points of what success looks like
- `## Notes` - Additional context, constraints, or details from spec
- `## History` - Completed features (append only)

## Task

Execute the requested action parsed from the user's string: {{args}}

| Action     | Description                               | Detailed Blueprint      |
| ---------- | ----------------------------------------- | ----------------------- |
| `load`     | Load a feature spec or inline description | See actions/load.md     |
| `start`    | Begin implementation, create branch       | See actions/start.md    |
| `test`     | Write and run unit tests for the feature  | See actions/test.md     |
| `review`   | Check goals met, code quality             | See actions/review.md   |
| `explain`  | Document what changed and why             | See actions/explain.md  |
| `complete` | Commit, push, merge, reset                | See actions/complete.md |

If no action is provided in {{args}}, explain the available options.
