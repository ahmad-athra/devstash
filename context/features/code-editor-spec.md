# Code Editor Spec

## Overview

Add Monaco Editor component for snippets and commands with copy button and macOS window styling.

## Requirements

- Create CodeEditor component using Monaco Editor with dark theme
- Replace Textarea with CodeEditor for snippets and commands only
- Keep Textarea for notes, prompts, and other non-code types
- Add macOS-style window dots (red/yellow/green) at top of editor
- Add quick copy button in editor header
- Add the language in editor header next to copy
- Support both display (readonly) and edit modes
- Make the height of the editor fluid but a max height of 400px and add a nice looking scrollbar that matches the theme
- Show the language's icon beside the language name in the editor header
- Snippets get an optional file name (e.g. `useDebounce.ts`), shown in the editor header and used by the image export
- Add an export button beside copy that turns the code into a shareable image (like carbon.now.sh, snappify, snippetbuilder) in its own dialog: live preview, background, theme, padding, window controls / file name / line numbers toggles, image scale, PNG or SVG download and copy as PNG
