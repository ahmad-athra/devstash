# Mixed item grid (/dashboard?filter=items): UI/UX Audit

## Summary
The mixed grid renders three card designs side by side (ItemCard fixed `h-[210px]`, ImageCard content-height with `aspect-video`, file ItemCard with a short file chip and no copy). Heights differ by row, and the three cards expose different actions and metadata. Most important change: give every card in a mixed grid the same fixed height and the same footer/header skeleton, with the image thumbnail filling the card body.

Evidence: ItemGrid.tsx:77-99, ItemCard.tsx:225-351, ImageCard.tsx:35-113; screenshot `.ui-check/2026-12-06T15-33-20-415Z/dashboard_filter_items-laptop.png` (also -mobile, -desktop). ui:check: 0 errors; warning of 48-49 icon-only buttons without aria-label/title (ItemCard pin/favorite at ItemCard.tsx:248-265).

## Current state
- Desktop (3 cols, `lg:grid-cols-3`): text cards are fixed 210px (ItemCard.tsx:230). The ImageCard height = 16:9 thumbnail (width ~330px gives ~185px) + ~50px title row, and the thumbnail grows with column width (at 1536px the card is ~250px+, at 2 cols/md ~330px). The row is as tall as the image card; neighbours are `h-[210px]`, so they leave a gap under them (grid items do not stretch because of the fixed height).
- Image card: title + pin/star only. No description, tags, date. Image cards in the screenshot show "Preview unavailable" for seeded items.
- File ItemCard: a short file chip (name + size) inside the preview box, then a footer with tags + date but no copy button (ItemCard.tsx:326). The body has dead space below the chip (Release Checklist card).
- Mobile: single column; image card ~ full-width 16:9 (about 200px at 360px) vs 210px text cards, so closer, but still inconsistent in anatomy.
- Branch note: file-only lists use FileRow (ItemGrid.tsx:41); mixed lists still use ItemCard for files, so the same file looks different on /items/files vs. here.

## Findings

### 1. Mixed row heights from variable-height ImageCard  [High]
- **Where**: ImageCard.tsx:40-42, ItemGrid.tsx:77-80
- **Problem**: `aspect-video` ties height to column width, ItemCard is a fixed 210px. Breaks "same thing, same look" (guideline 5) and scanning rhythm.
- **Recommendation**: in the mixed grid (not gallery) give ImageCard the same fixed height as ItemCard and let the thumbnail fill: card `relative h-[210px] overflow-hidden p-0`, thumbnail wrapper `absolute inset-0` (drop `aspect-video`), `object-cover`. Pass a prop, e.g. `layout="fill" | "gallery"`; gallery (images-only) keeps `aspect-video`. Better: define one constant `GRID_CARD_HEIGHT = 'h-[210px]'` in ItemCard.tsx and use it in both.
- **Why it is faster**: uniform rows, no gaps, eye moves along a steady grid.

### 2. Image card title row sits below the image as a different anatomy  [High]
- **Where**: ImageCard.tsx:69-112
- **Problem**: icon tile + title + actions are at the bottom, while every other card has them at the top. Same actions are in different places (guideline 1).
- **Recommendation**: in fill layout, put the same header row on top over a scrim: `absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3 bg-gradient-to-b from-black/70 to-transparent` with the identical icon tile (`p-1.5 rounded-md text-(--card-color) bg-[color-mix(in_srgb,var(--card-color)_8%,transparent)]`), `text-sm font-semibold text-white truncate` title, pin/star buttons at top-right. Use `opacity-60` (not 40) for buttons over the image for contrast. Add a bottom strip `absolute inset-x-0 bottom-0 ... bg-gradient-to-t from-black/70 to-transparent px-3 py-2 text-[10px] font-mono` with the date (see #3).
- **Why it is faster**: pin/star and title are always at the same spot.

### 3. Image cards lack tags/date; footers differ  [Medium]
- **Where**: ImageCard.tsx (no footer), ItemCard.tsx:307-350
- **Recommendation**: extract a shared `CardFooter` (tags with `truncate`, `+N`, optional action slot, date) from ItemCard.tsx:307-350 and reuse it in ImageCard's bottom strip (tags max 2 + date, no description to keep the image visible). Drop the blur/black scrim only if the thumbnail is loaded; the "Preview unavailable" state keeps `bg-[color-mix(in_srgb,var(--card-color)_6%,transparent)]`. Use tag chip color via `getTagColor` in both (the cards still use plain `bg-zinc-800` chips; guideline 2/5).
- **Why it is faster**: same scan path for date and tags on every card.

### 4. File cards: dead space and missing action  [Medium]
- **Where**: ItemCard.tsx:288-302, 326
- **Problem**: file chip fills only ~40px of the preview area; no primary action (copy is hidden for FILE).
- **Recommendation**: for `contentType === 'FILE'` swap the Copy button for a Download button (`Download` lucide, `aria-label="Download"`, `title="Download"`, `href={getItemFileUrl(item.id,{download:true})}`, `stopPropagation`, disabled when `!item.hasFile`) in the same footer slot, so every card has one primary action in the same position. Use `lib/file-icons.ts` icon per extension in the chip (already added on this branch) so files are recognisable by icon+color, not the gray generic page. Make the preview box `flex-1` (instead of `max-h-[70px]`) with `items-center` so the chip is vertically centred or add the extension badge (`text-[10px] font-mono uppercase`).
- **Why it is faster**: one-click grab of the file, same position as copy.

### 5. Unlabeled icon buttons on ItemCard  [Medium]
- **Where**: ItemCard.tsx:248-265 (and dashboard variant 153-164, 207-218)
- **Recommendation**: copy ImageCard's pattern: `type="button"`, `aria-label`, `aria-pressed`, `title`. Also unify the favorite color: ItemCard dashboard uses `text-amber-400`, grid `text-yellow-500`.
- **Why it is faster**: tooltips and screen-reader names; consistent star color.

### 6. Mixed vs file-only rendering of files  [Low]
- **Where**: ItemGrid.tsx:41
- **Recommendation**: keep the file list only for file-only lists, but in the mixed grid make the file card visually the same as in #4 (extension icon). Do not introduce rows into the mixed grid.

### 7. Optional: hover action reveal  [Low]
Action buttons are `opacity-40` until hover; on touch devices they never reach 100%. Use `opacity-60 group-hover:opacity-100 focus-visible:opacity-100` for all cards (ItemCard.tsx:246, ImageCard.tsx:82).

## Suggested ImageCard skeleton (mixed grid)
```tsx
<div className={`${BASE_CARD_INTERACTION_CLASSES} relative h-[210px] overflow-hidden bg-zinc-900/40 border-zinc-800/80`}>
  <div className="absolute inset-0 bg-zinc-950/70"> {/* img: h-full w-full object-cover group-hover:scale-105 */} </div>
  <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3 bg-gradient-to-b from-black/70 to-transparent">…header…</div>
  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-3 py-2 bg-gradient-to-t from-black/70 to-transparent text-[10px] font-mono text-zinc-300">…tags + date…</div>
</div>
```
(Gradients use black/transparent per the existing dialog backdrop pattern; if a token is preferred, add `--color-scrim` in globals.css `@theme static`.)

## Later ideas
- Mixed grid with `grid-flow-dense` and `row-span-2` for image cards (masonry feel) if the user prefers visible images over rhythm.
- Group the mixed view by type sections with a type-colored header.
