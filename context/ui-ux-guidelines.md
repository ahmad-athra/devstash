# UI/UX Guidelines

DevStash is a tool developers open many times a day to grab something and leave. Every screen is judged by one question: **how fast can the user find, recognize and act on what they came for?**

These rules apply to every feature. The `ui-ux-designer` agent reviews against them.

## 1. Speed first

- The primary content (the code, prompt, command, link) is the first thing the eye lands on. Everything else supports it.
- The most common actions are one click or keystroke away and always in the same place.
- No page navigation for quick looks. Open details in place (drawer, popover), fetch on demand and show a skeleton while loading.
- Avoid extra confirmation steps for cheap, reversible actions. Keep confirmation for destructive ones.

## 2. Color before text

Users recognize color faster than they read. Use color as the first signal, and text as confirmation.

- **Item types** always use their type color (`--color-snippet`, `--color-prompt`, ...): card left border, icon tile, header label, description accent.
- **Collections** use their dominant item type color (`getCollectionThemeColor`), the same in the sidebar, collection cards and item chips.
- **Tags** use a stable color per tag name (`getTagColor`, palette `--color-tag-0..9`), so the same tag looks the same everywhere.
- Tint pattern: text in the color, background ~10% and border ~25-30% of it via `color-mix`, driven by a CSS variable (`--chip-color`, `--type-color`, `--card-color`).
- Never use color as the *only* signal for state that matters (pair with an icon, `aria-pressed`, or a tooltip).
- Colors come from CSS variables / design tokens in `src/app/globals.css`. No hardcoded hex in components.

## 3. Icons over labels

- Prefer icon-only buttons and type icons over text labels or type-name pills, when the icon is well known (star, pin, pencil, trash, X, copy).
- Every icon-only button has an `aria-label` and a `title` tooltip.
- Type is shown by icon + color, not by writing the type name on cards.

## 4. Hierarchy: important first, metadata last

- Order in detail views: content > description > tags / collections > metadata.
- Low-value metadata (created / updated dates, ids, sizes) goes in a compact, muted footer, not in a section of its own. Use relative time for recency ("updated 2 days ago") with the exact date in a tooltip.
- One header row for identity + actions: type icon, type label, title on the left; icon actions on the right; close last after a divider.

## 5. Density and consistency

- Compact but breathable: small uppercase section labels, 12-14px body text, monospace for code and tags.
- Reuse existing components and patterns (`ItemCard`, `CollectionCard`, the drawer header, chip styles) before inventing new ones.
- Same thing, same look, everywhere: a tag, collection or type must render identically on cards, sidebar and drawer.

## 6. Every state is designed

For any data-driven UI, define: loading (skeleton matching the final layout), empty, error (non-blocking, keep showing what we have), and success feedback (toast for copy / save / delete).

## 7. Responsive and accessible

- Works from 360px phones up. Never a horizontal page scrollbar: headers and toolbars shrink (truncate text, collapse labels to icons) instead of overflowing.
- One vertical scroller per surface. No scroll areas nested inside a scrolling drawer or page; long code scrolls horizontally only. Overlays lock the page behind them. Drawers are full width on mobile; titles truncate with an ellipsis instead of pushing actions out; action rows never wrap.
- Touch targets at least 32px. Visible focus rings. Escape closes overlays.
- Text contrast stays readable on the dark theme (avoid gray-on-gray below zinc-500 for content).

## Checking the real UI

`pnpm ui:check` (dev server running) signs in as the demo user, screenshots pages and the item drawer at mobile / tablet / desktop sizes into `.ui-check/<timestamp>/` and flags: horizontal overflow, nested scrollbars, background scrolling behind overlays, font fallback, unlabeled icon buttons, small touch targets, text spilling out of its box, and console / hydration errors. Run it after every UI change. Options: `--pages dashboard,items/snippets`, `--viewports mobile,tablet,laptop,desktop`, `--no-drawer`.

## User preferences on record

- Simple, icon-based headers (2026-11-29, item drawer).
- Icon-only type indicators on item cards, no type text (2026-11-29).
- Color-rich chips for tags, collections and description (2026-11-29).
- Created / updated details live in the drawer footer, not as a body section (2026-11-29).
