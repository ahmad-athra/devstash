# Fix: Consistent Item Card Quick Actions

## Overview

Item cards don't offer the same actions in the same places. Image cards have no quick actions at all, and when a card has no tags its footer actions jump to the left. UI/UX audit: `docs/ui-ux/card-quick-actions-audit.md`.

Target anatomy for every card: **header** = type tile + title on the left, Pin + Favorite on the right; **footer** = tags on the left, type-specific quick actions on the right, date last.

## Fix 1: Footer actions jump left when a card has no tags

### Problem

`ItemCard` grid footer is `justify-between` with `CardTags` on the left and actions + date on the right. `CardTags` returns `null` with no tags, so the right group becomes the only child and sits on the left. This happens for every type (snippet, prompt, command, note and link Copy + date; file Preview + Download), not just files.

### Expected

Actions and date stay on the right whether or not the item has tags.

### Acceptance criteria

- A card with no tags shows its actions and date right-aligned, in the same place as a card with tags, for every item type.
- The tags slot is always present (`min-w-0 flex-1` wrapper) or the right group has `ml-auto`.

## Fix 2: Image cards have no quick actions

### Problem

`ImageCard` (gallery and fill layouts) only has Pin / Favorite. Users must open the drawer to view the image fullscreen or download it.

### Expected

Image cards have **Preview** (opens the existing `ImageFullscreen` directly) and **Download** (reuses `FileDownloadButton`).

### Acceptance criteria

- Fill layout: Preview + Download in the bottom-right group, before the date. Gallery layout: on a pill in the bottom-right corner of the thumbnail (the title row keeps the date and Pin / Favorite).
- Neither button opens the drawer (stop propagation, including events bubbling from the portaled fullscreen view); Escape closes only the fullscreen view.
- Both are disabled when `hasFile` is false (seeded placeholders).
- Icon-only with `aria-label` + `title`, 32px targets, dimmed with `CARD_ACTIONS_REVEAL` like other card actions.

## Fix 3: No quick way to read an image's description

### Problem

Image cards never show the item description; users must open the drawer to read it.

### Expected

- Desktop: hovering or focusing the card fades in the description over a bottom scrim (`line-clamp-3`).
- Touch: an **Info** icon button (`aria-pressed`, only rendered when the item has a description) toggles the same overlay. Tapping the card itself still opens the drawer.

### Acceptance criteria

- The description is readable on the image (contrast per `ui-ux-guidelines.md`) in both layouts and doesn't change the card height.
- No Info button when there is no description.

## Fix 4: Inconsistent action sets across types

### Problem

- Copy has no `cursor-pointer`, no disabled style and no `CARD_ACTIONS_REVEAL`, so it is always at full opacity while file actions are dimmed.
- Link cards have only Copy, with no way to open the link.

### Expected

A shared `CardActions` container in `CardParts.tsx` with one button style, used by every card kind. Action set per type:

| Type                            | Quick actions                               |
| ------------------------------- | ------------------------------------------- |
| snippet, prompt, command, note  | Copy                                        |
| link                            | Open (new tab, `noopener`) + Copy           |
| file                            | Preview (when previewable) + Download       |
| image                           | Preview + Download (+ Info with description) |

### Acceptance criteria

- All card actions share the same size (32px), hover, focus ring, cursor, disabled style and reveal opacity.
- Link Open opens the URL in a new tab without opening the drawer.
- Pin / Favorite: both always shown on grid cards and gallery image cards; the dashboard variant keeps showing only the active one (by design).

## Fix 5: Small consistency items

### Problem

- `ItemCard` and `ImageCard` format dates with `toLocaleDateString`, `FileRow` uses `formatShortDate`.
- Footer buttons are about 26px, below the 32px touch-target rule.

### Expected

- Every card uses `formatShortDate` with the exact date in a `title` tooltip.
- Card action buttons are `size-8`.

### Acceptance criteria

- `pnpm ui:check` on `dashboard?filter=items`, `items/images`, `items/files`, `items/snippets` and `items/links` reports no errors and no small-touch-target warnings on cards, at 360px too.

## Fix 6: Relative dates on cards for the last week

### Problem

Cards show a short calendar date ("Dec 6") even for items added minutes ago, so recency isn't obvious at a glance.

### Expected

- Within the last 7 days, card dates are relative: "just now", "12 minutes ago", "3 hours ago", "2 days ago". Hovering shows the exact formatted date in a `title` tooltip.
- Older than 7 days: unchanged (current short date).
- Same rule on every card kind (ItemCard grid / dashboard, ImageCard fill, FileRow).

### Acceptance criteria

- A shared helper in `src/lib/date.ts` (e.g. `formatCardDate(iso, now)`) returns the relative text under 7 days and the short date otherwise, with unit tests at the boundaries (59 s, 59 min, 23 h, 6 d 23 h, exactly 7 d, invalid date, future date).
- No hydration mismatch: the relative text is computed on the client (or the server text is replaced after mount without a console error).

## Fix 7: Pin, favorite and date hard to see on image cards

### Problem

On image cards in the fill layout, the gray Pin / Favorite icons (`text-zinc-500`, 60% opacity) and the date sit directly on the image. On bright or warm images (see a red/yellow gradient) they nearly disappear, unlike on other cards.

### Expected

Controls over images sit on a small frosted "glass" pill: `bg-black/45 backdrop-blur-sm rounded-md` with a faint `ring-white/10`, icons and date in `text-white/90`. The header actions pill, the footer actions + date pill, and the Info / description overlay use the same treatment. Active pin / favorite keep their blue / yellow colors. Over images the actions are not dimmed to 60% (the pill already keeps them quiet); on other cards `CARD_ACTIONS_REVEAL` stays.

### Acceptance criteria

- Pin, Favorite, Preview, Download and the date are readable on a white, a yellow and a dark image (text contrast per `ui-ux-guidelines.md`).
- Card height and layout don't change.
