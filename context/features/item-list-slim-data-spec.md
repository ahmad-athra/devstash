# Slim Item List Data

## Overview

The item lists (dashboard, `/items/[type]`, collections, sidebar counts) currently ship the **full** data of every item to the browser, including the complete `content` of every snippet, prompt, command and note. The workspace layout loads it all once:

- `getItems(userId)` in `src/lib/db/items.ts` returns every field (`content`, `fileUrl`, collections, ...) for every item.
- `getCollections(userId)` in `src/lib/db/collections.ts` loads every item again inside each collection, also with full `content`.

So the item drawer's "fetch full detail on click" adds little: the data is already in the page. The initial payload also grows with every item the user saves, which slows down the first load as stashes get bigger.

Goal: lists carry only what a card needs. Full detail (content, collections, file URL) loads on demand through `GET /api/items/[id]` when the drawer opens.

## Requirements

### Types

- Add an `ItemSummary` type in `src/types/dashboard.ts` for card / list data:
  - `id`, `title`, `description`, `contentType`, `language`, `isFavorite`, `isPinned`, `itemType`, `tags`, `createdAt`, `updatedAt`
  - `contentPreview`: the first ~200 characters of `content` (TEXT items only), enough for the one-line card preview
  - `url` for URL items (short, shown on the card), `fileName` / `fileSize` for FILE items
  - no `content`, no `fileUrl`, no `collections`
- `Item` (full detail) stays as it is and is only produced by `getItemById` / the API route.
- Components that only render cards (`ItemCard`, `ItemGrid`, dashboard widgets, sidebar counts) take `ItemSummary`.

### Data fetching

- `getItems` uses a Prisma `select` with only the summary fields and maps `content` to `contentPreview` on the server. Truncating on the server is enough for now: the database still reads full rows, but the browser no longer receives them. Truncating in SQL can come later.
- `getCollections` loads only what collection cards need for each item: `id` and `itemType` (for the dominant color and the type icons), not full items.
- Put the preview truncation in a small utility (e.g. `src/lib/item-preview.ts`) with unit tests: empty / null content, short content, long content, multi-line content, and not cutting a character in half.

### Drawer

- The drawer always fetches `/api/items/[id]` on open and shows the skeleton until it arrives. The header (type, title, favorite, pin) renders right away from the summary.
- Edit is disabled (or shows a small spinner) until the full detail has loaded, so the form never starts from preview data.
- Optional: keep fetched details in a small client cache (by item id) so reopening an item is instant. Update the cache on save and drop the entry on delete.

### Behaviour that depends on full content (decide before starting)

1. **Copy button on cards:** it currently copies `item.content`, which the card will no longer have. Options:
   - a) fetch `/api/items/[id]` on click and then copy (show a spinner on the button; Chromium allows clipboard writes shortly after the click)
   - b) remove copy from cards and keep it in the drawer only
   - c) keep the full `content` only for items short enough to copy (e.g. commands)
   - Recommendation: **a**. It keeps the one-click copy developers rely on.
2. **Search:** client-side search currently matches inside full `content`. With summaries it can only match title, description, tags, type and the preview. Options:
   - a) accept this until the planned server-side Search feature (Postgres full-text search, see project overview)
   - b) add a small search API now
   - Recommendation: **a**, and note the limitation in the search placeholder/tooltip.

### Out of scope

- Server-side / full-text search
- Pagination or infinite scroll of the lists
- Persisting create / edit / delete to the database (still client-only state)

## Acceptance

- The page HTML / RSC payload for `/dashboard` and `/items/snippets` no longer contains full item content (check a long snippet: only its first ~200 characters appear).
- Opening an item on a throttled network (DevTools "3G") shows the skeleton, then the full content.
- `pnpm ui:check` passes with no errors (it already fails if opening the drawer makes no `/api/items/[id]` request).
- `pnpm test` and `pnpm build` pass, with new tests for the summary mapping and the preview utility.

## Reference

- Drawer and fetch-on-click: `context/features/item-drawer-spec.md`
- Related fix: `fix/item-drawer-detail-fetch` (the drawer was skipping the fetch for every seeded item because of an id-prefix check)
