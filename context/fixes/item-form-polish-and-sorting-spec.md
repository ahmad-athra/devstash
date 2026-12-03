# Fix: Item Form Polish & Newest-First Sorting

## Overview

Four fixes found while using the item drawer and the Add Item dialog:

1. Tags are typed as one comma-separated text box.
2. The drawer edit form and the Add Item dialog look plain next to the colorized detail view.
3. A newly added (or just edited) item doesn't show up first in the dashboard lists.
4. The language field accepts any text, so users can enter languages we can't highlight.

All four touch the shared `ItemEditForm` (`src/components/dashboard/item-drawer/ItemEditForm.tsx`), which both the drawer edit mode and `CreateItemDialog` use, so each fix applies to both surfaces.

## Fix 1: Tags input with chips

### Problem

Tags are a plain text input (`ItemEditForm.tsx`, "Separate tags with commas."). Users can't see where one tag ends, can't remove a single tag without editing the text, and the tags don't look like the colored tag chips used everywhere else.

### Expected

A tags input modeled on the shadcn.io Tags Input design (https://www.shadcn.io/ui/tags-input):

- **Chips inside the box:** each tag renders as a chip inside the same bordered box as the text field, with an `X` remove button per chip (`aria-label="Remove tag <name>"`). The text field follows the last chip and wraps to new lines as tags are added.
- **Tag colors:** chips use the same per-name color as the detail view (`getTagColor` + the `--chip-color` tint pattern, monospace text), so a tag looks identical in view, edit and create.
- **Keyboard:**
  - `Enter` or `,` adds the typed text as a tag (trimmed; empty input does nothing). `Enter` must not submit the form while there is text in the tags field.
  - `Backspace` in an empty field highlights the last chip; a second `Backspace` (or `Delete`) removes it.
  - `ArrowLeft` / `ArrowRight` move the highlight between chips; `Escape` clears the highlight (and must not close the drawer or dialog while a chip is highlighted).
  - Pasting `a, b, c` adds three tags.
  - Leaving the field (blur) adds any typed text as a tag, so nothing typed is lost on Save.
- **Rules:** no duplicates (case-insensitive; adding an existing tag highlights it briefly instead), each tag max 30 characters, max 20 tags. Over-limit input shows a field error, not a silent drop.
- **Optional clear-all** button at the end of the box when there are tags (`aria-label="Clear all tags"`).

### Acceptance criteria

- Drawer edit mode and the Add Item dialog both use the new input, prefilled with the item's tags in edit mode.
- Saved tags are exactly the chips shown (no stray text, no duplicates); existing `updateItem` / `createItem` behavior is unchanged.
- Fully keyboard-usable with a visible focus ring; chips and remove buttons meet the 32px touch target on mobile (the whole chip row can be tapped to focus the field).
- Works at 360px width without horizontal overflow.

### Notes

- Base UI has no tags-input primitive (the shadcn.io version uses Ark UI). Build a small local component, `src/components/ui/tags-input.tsx`, on top of the existing styles instead of adding Ark UI as a dependency. Ask before adding a new dependency.
- The draft currently keeps tags as a comma-separated string (`ItemDraft.tags`, `parseTagInput` in `src/lib/item-schema.ts`). Switch the draft to `string[]` and move tag normalization (trim, dedupe, length / count limits) into a pure helper in `src/lib/` with tests. Update `itemToDraft`, `EMPTY_ITEM_DRAFT`, `buildCreatePayload` and the update payload builder to match, and add the same limits to the Zod `tags` schema so the server enforces them too.

## Fix 2: Colorized edit and create forms

### Problem

The detail view (`ItemDetailView.tsx`) is color-rich: a type-tinted description accent driven by `--type-color`, per-name tag chips and collection chips in their type color. The edit form and the Add Item dialog are plain gray labels and inputs, so switching from view to edit loses the type identity.

### Expected

The edit form and create dialog use the same visual language as the detail view:

- **Type color everywhere:** the form root sets `--type-color` from the item's type (create: the currently selected type, updating live when the type changes). Focus rings and the focused border of inputs use the type color (`color-mix` tint), not the default gray / blue.
- **Description field** gets the same left accent bar and ~7% type tint as the description block in the view.
- **Content field** (snippet / prompt / command / note) looks like the view's code block (monospace, same surface), with a type-colored left accent.
- **Section labels** match the view's small uppercase labels.
- **Tags** use the colored chips from Fix 1; **collections** (display only in edit) render with the same collection chips as the view.
- **Add Item dialog header** shows the selected type's icon tile in its color, like the drawer header; the Create button uses the type color.
- All colors come from CSS variables / existing tokens in `src/app/globals.css`. No hardcoded hex.

### Acceptance criteria

- Opening an item, then pressing Edit, keeps the same colors and section order; only the fields become editable.
- In the Add Item dialog, changing the type immediately recolors the form.
- Text and placeholder contrast stays readable on the dark theme (per `context/ui-ux-guidelines.md`, nothing below zinc-500 for content); yellow (`note`) stays legible.
- Error states (field errors) remain clearly red and distinct from the type color.
- `pnpm ui:check` (drawer edit mode, New Item dialog) reports no new errors.

### Notes

- Extract the shared chip / accent class strings from `ItemDetailView.tsx` (`CHIP`, `chipStyle`, the description accent) into one shared module used by the view and the form, so they can't drift apart.

## Fix 3: Newest item first in dashboard lists

### Problem

After creating an item it appears in a seemingly random spot instead of at the top, and an edited item doesn't move up. Ordering is inconsistent today:

- `getItems` (`src/lib/db/items.ts`) orders by `createdAt`.
- `filteredItems` in `src/context/DashboardContext.tsx` sorts pinned first, then by `createdAt`.
- `DashboardClient.tsx`: "Recent" sorts by `createdAt`; **Pinned** and **Favorites** don't sort at all and just take the first 4 in array order.
- The sidebar sorts by `updatedAt`.

### Expected

- Every item list (dashboard Recent / Pinned / Favorites widgets, `/items/[type]`, favorites, collection views, search results) is ordered **most recently updated first** (`updatedAt` desc), with pinned items first where pinning applies today.
- A new item appears first immediately after Create, without a page reload; an edited item moves to the top after Save.
- Toggling favorite / pin follows the same rule (whatever `updatedAt` the server returns).

### Acceptance criteria

- Create an item on `/dashboard` and on `/items/snippets`: it is the first card in every list it belongs to (after pinned items).
- Edit an older item: after Save it moves to the top.
- After `router.refresh()` and after a full reload, the order is the same as right after the client update (no jump).

### Notes

- Confirm the root cause on `start` (check what `createdAt` / `updatedAt` the new item has in context state, and the unsorted Pinned / Favorites widgets).
- Put the ordering in one pure helper in `src/lib/` (e.g. `sortItemsByRecent`, pinned-first option) used by the context, the dashboard widgets and the sidebar, with tests (ties, invalid dates, pinned-first). Change `getItems` `orderBy` to `updatedAt: 'desc'`.
- Collection ordering is out of scope.

## Fix 4: Language dropdown

### Problem

The Language field (snippet and command, `ItemEditForm.tsx`) is free text, so users can type values the code view can't highlight or that don't match each other ("JS", "javascript", "Javascript").

### Expected

- Language is a `Select` (the existing shadcn `src/components/ui/select.tsx`) with a fixed list of supported languages, each with a display label (e.g. "TypeScript") and a stored value (e.g. `typescript`).
- **Snippet** lists common programming / markup languages (TypeScript, JavaScript, TSX, JSX, Python, Go, Rust, Java, C#, C, C++, PHP, Ruby, Swift, Kotlin, SQL, HTML, CSS, JSON, YAML, Markdown, Bash, Shell, PowerShell, Dockerfile, GraphQL, Plain text).
- **Command** lists shells only (Bash, Shell, Zsh, PowerShell, CMD, Fish, Plain text).
- A "None" option clears the language.
- An existing item whose stored language isn't in the list still shows its value (as an extra "<value> (custom)" option) and saves unchanged unless the user picks another one.

### Acceptance criteria

- Users can't save a language outside the list for new values; the server rejects unknown languages with a field error (except the item's unchanged existing value).
- The dropdown is keyboard-usable, fits the drawer at 360px and isn't clipped by the drawer or dialog.
- The detail view shows the language's display label.

### Notes

- Define the lists once in `src/lib/languages.ts` (`SNIPPET_LANGUAGES`, `COMMAND_LANGUAGES`, `getLanguageLabel`, `isSupportedLanguage(type, value)`) with tests, and use them in the form, the Zod schema and the detail view. If a syntax highlighter is added later, align the values with its language ids.
- Don't migrate existing data; normalizing old free-text values is out of scope.

## Testing

- Unit tests (Vitest, `src/lib/` and `src/actions/` only): tag normalization helper, updated `item-schema` helpers (array tags, tag limits, language validation), `sortItemsByRecent`, `languages.ts`, and the `createItem` / `updateItem` actions for the new validation errors. Component tests stay out of scope.
- Verify in the browser with `pnpm ui:check --pages dashboard,items/snippets` (drawer view, edit mode, New Item dialog) at mobile, tablet and desktop, and check by hand: tag keyboard behavior, type recoloring in the dialog, new / edited item ordering, and the language dropdown.
- `pnpm test` and `pnpm build` must pass.
