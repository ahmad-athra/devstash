# Card quick actions: UI/UX Audit

## Summary
Quick actions differ by card kind: text and link cards have Copy, file cards have Preview + Download, and image cards have none. The footer alignment bug is not file-specific. It hits every `ItemCard` with no tags. The most important change is to build one shared `CardActions` footer and use it on every card, including images.

Evidence: `.ui-check/2026-12-06T19-15-43-524Z/` (`items_images-desktop.png` etc.). 0 errors. `ui:check` also lists an unlabeled icon-button warning on the header's `<a.p-1.5.rounded-lg.border>` link and on `<button.hidden.md:flex>`. These are not card controls and are out of scope here.

## Current state
- **ItemCard grid** (`ItemCard.tsx:244-345`): header has the type tile and title on the left, and Pin + Favorite on the right at 60% opacity. Below that come the description, then a content preview (code, URL, or the file tile). The footer has tags on the left and, on the right, either Preview + Download (files) or Copy (TEXT and URL), then the date.
- **ImageCard gallery** (`ImageCard.tsx:116-126`): a 16:9 thumbnail, then a title row with Pin + Favorite. There is no footer, no actions, and the description is not shown anywhere.
- **ImageCard fill** (`ImageCard.tsx:94-113`): scrims over the thumbnail, with the header on top and tags + date on the bottom. There are no quick actions and no description. The only way to a full view is click, drawer, then the fullscreen button in `ItemFileView`.
- **FileRow** (`FileRow.tsx`): this is the `/items/files` list. It has Preview + Download on the right in the file row.

## Findings

### 1. Footer right group jumps left when there are no tags  [High]
- **Where**: `ItemCard.tsx:299-343`. `CardTags` returns null (`CardParts.tsx:64`), so the `justify-between` footer has a single child (the right group) and it sits at the start.
- **Scope**: this affects ALL kinds, not just files. Snippet, prompt, command, note and link cards with no tags show Copy + date on the LEFT. The dashboard variant is fine because it falls back to `#stash`. `ImageCard` fill is fine because its date has `ml-auto`.
- **Recommendation**: add `ml-auto` to the right group (`<div className="ml-auto flex items-center gap-2">`). Better, render `CardTags` inside a `min-w-0 flex-1` wrapper that is always present, so the layout never depends on whether tags exist. Do the same for the ImageCard footer.
- **Why it is faster**: actions stay in the same spot on every card, so the eye and pointer don't hunt.

### 2. Image cards have no quick actions  [High]
- **Where**: `ImageCard.tsx` (both layouts).
- **Problem**: images are the only kind where Download and Preview need a drawer round trip. This breaks guideline 1 (common actions are one click away).
- **Recommendation**:
  - Add Preview (`Maximize2` or `Eye`) and Download (`Download`) icon buttons.
  - Preview opens `ImageFullscreen` (already built, with an `accentColor` prop) directly from the card. Wrap it as a `span.contents onClick={stopPropagation}`, as `FilePreviewButton` does.
  - Download reuses `FileDownloadButton` with `hasFile` (disabled when false).
  - Place them in the footer right group: on fill, over the bottom scrim before the date; on gallery, in the title row after Pin/Favorite, or in a small bottom-right overlay on the thumbnail.
  - Use the existing `CARD_ACTIONS_REVEAL` (60% opacity, 100% on hover or focus) so touch users still see them.
  - Buttons must be at least `size-8` with `aria-label` and `title`.

### 3. Description is invisible on image cards  [High]
- **Where**: `ImageCard.tsx`. `item.description` is never rendered.
- **Recommendation** (best option): a hover/focus overlay on desktop, plus an info toggle for touch.
  - Desktop (`@media (hover:hover)`): on `group-hover` or `group-focus-within`, fade in a bottom-up scrim (`from-black/85`) with the description (`line-clamp-3 text-xs text-zinc-200`). Keep the tags and date row visible above it. Do not use a tooltip alone. It is slow to appear, truncates and is unreadable on touch.
  - Touch: there is no hover, so add an `Info` icon button (`aria-label="Show description"`, `aria-pressed`) in the action cluster. It toggles the same overlay. Only render it when `description` exists. Tapping the card still opens the drawer. Also put the description in the thumbnail `alt` fallback or `title` for screen readers.
- **Why it is faster**: the user can read what an image is without opening the drawer.

### 4. Inconsistent action set per type  [Medium]
- **Where**: `ItemCard.tsx:302-338`, `ImageCard.tsx`, `FileRow.tsx`.
- **Problems**:
  - `FilePreviewButton` returns null for non-previewable extensions, so file cards can show only Download (or nothing next to the date).
  - The Copy button has no `cursor-pointer`, no disabled style and no `CARD_ACTIONS_REVEAL` wrapper. File actions do have the reveal wrapper. So Copy is always 100% and file actions are dimmed.
  - Links have Copy only, with no Open.
- **Recommendation**: extract `CardActions` in `CardParts.tsx` using one button class (the current `CARD_FOOTER_BUTTON`) and the same reveal wrapper. Footer layout is always: tags left (flex-1, truncating), actions right, date last. Header is always: type tile + title left, Pin + Favorite right.
- **Action set**:
  - snippet, command, prompt, note: Copy.
  - link: Open (`ExternalLink`, `target=_blank rel=noopener noreferrer`, stop propagation), then Copy.
  - file: Preview (when previewable) + Download.
  - image: Preview (`ImageFullscreen`) + Download, plus Info when there is a description.

### 5. Pin/Favorite availability differs by variant  [Medium]
- **Where**: `ItemCard.tsx:185-191` and `233-237`. The dashboard variant shows only Pin or Favorite, depending on the widget. The grid shows both. The compact variant shows neither.
- **Recommendation**: keep this, since it is deliberate for the widgets. Document it so the grid and gallery stay "Pin + Favorite, both always".

### 6. Date is missing on gallery image cards and FileRow uses a different format helper  [Low]
- **Where**: `ImageCard.tsx:116`, `ItemCard.tsx:114` vs `FileRow.tsx` (`formatShortDate`).
- **Recommendation**: use `formatShortDate` everywhere (it avoids hydration locale issues) and add the relative time with the exact date in a `title`. Gallery can stay date-free, since the drawer has it.

### 7. Touch targets  [Low]
- **Where**: `CARD_FOOTER_BUTTON` and the Copy button are `p-1.5` with a 14px icon, which is about 26px. This is below the 32px guideline. Use `size-8` with `inline-flex items-center justify-center` for card actions.

## Wireframe (shared footer)
```
Desktop / mobile, every ItemCard
+------------------------------------------+
| [icon] Title                    [pin][star]|
| description...                             |
| [ content preview ]                        |
|--------------------------------------------|
| #tag #tag +2        [action][action] Mar 4 |   <- tags left, actions right (ml-auto)
+------------------------------------------+

Image card (fill), hover or Info toggle
+------------------------------------------+
| [icon] Title                    [pin][star]|
|            (thumbnail)                     |
| description, 3 lines (overlay)             |
| #tag #tag        [info][eye][download] Mar 4|
+------------------------------------------+
```

## Suggested fix goals
1. Make the footer right group `ml-auto` and keep `CardTags` in a stable wrapper, on ItemCard and ImageCard (finding 1).
2. Add Preview + Download to both ImageCard layouts, reusing `ImageFullscreen` and `FileDownloadButton` (finding 2).
3. Add the hover/focus description overlay and an Info toggle for touch on ImageCard (finding 3).
4. Extract a shared `CardActions` with the per-type action set, add Open for links, and unify button styling, opacity reveal and the 32px target (findings 4 and 7).

## Later ideas
- Keyboard shortcut on the focused card (`c` copy, `d` download).
- A Pin/Favorite toggle in `FileRow`.
