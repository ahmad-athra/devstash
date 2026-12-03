# Item Create

## Overview

Add new items via a modal dialog. Opens from the "Add Item" button in the top bar.

## Requirements

- Use shadcn Dialog component
- Type selector as a dropdown (shadcn Select) listing every item type with its icon and color
  - Creatable now: snippet, prompt, command, note, link
  - file / image are listed but disabled until file uploads exist
- Fields shown based on selected type:
  - All types: title (required), description, tags
  - snippet/command: content, language
  - prompt/note: content
  - link: URL (required)
- Server action `createItem` with Zod validation
- Query function `createItem` in `lib/db/items.ts`
- Toast on success, close modal and refresh
- Remove the old drawer "create item" path (client-only items), now unreachable
