# Fix: Drawer Glass Backdrop & Signed-in Home Redirect

## Overview

Two small fixes found while using the app:

1. The item drawer blurs the page behind it so much that the dashboard list can't be read while the drawer is open.
2. Signed-in users who open `/` land on the marketing page instead of their dashboard.

## Fix 1: iOS-style glass drawer instead of a blurred page

### Problem

Opening the item drawer puts a dark, blurred overlay over the whole page (`SheetOverlay` in `src/components/ui/sheet.tsx`: `bg-black/60 backdrop-blur-xs`). The dashboard list behind it becomes unreadable, so users can't compare the open item with the list or find the next item to open.

### Expected

An iOS-style "glass" look: the **page stays sharp and readable**, and the glass effect is on the **drawer panel**.

- **Backdrop (page behind the drawer):** no blur. At most a light dim (around `bg-black/20`) so the drawer still looks like it sits above the page. Card titles and previews in the list stay readable.
- **Drawer panel:** frosted glass. A translucent surface with a strong backdrop blur and a little saturation (for example `bg-<surface>/70 backdrop-blur-xl backdrop-saturate-150`), a thin light border on its left edge (`white/10`), and the existing shadow.
- **Drawer content stays readable:** text, code blocks and inputs inside the drawer keep their current contrast. Code blocks, inputs and other inner surfaces keep a solid (or nearly solid) background, so the page doesn't show through behind code.
- **Fallback:** when `backdrop-filter` isn't supported, the panel uses a solid background (`supports-backdrop-filter:` variant), never a see-through panel without blur.

### Acceptance criteria

- With the drawer open on `/dashboard` and `/items/snippets`, the item cards behind it can be read on desktop and tablet.
- The drawer panel visibly frosts whatever is behind it and its text passes the contrast rules in `context/ui-ux-guidelines.md`.
- Clicking the backdrop still closes the drawer, Escape still closes it, and page scroll stays locked behind it (no behavior change).
- On mobile the drawer is full width, so the change is only visible on the panel itself. It must still look right there.
- `pnpm ui:check` reports no new errors.

### Notes

- Change the item drawer only, not the shared `Sheet` default: the landing page mobile menu (`LandingNavbar`) also uses `Sheet` and keeps its current look. Pass the new styles from `ItemDrawer.tsx` (`className` and `overlayProps.className`), or add an opt-in variant to `SheetContent`.
- `ItemDrawer.tsx` currently hardcodes `bg-[#0f0f12]` on `SheetContent`. Replace it with design tokens in `src/app/globals.css` (for example `--glass-surface` and `--glass-border`) per the "no hardcoded hex" rule.
- The delete confirmation `AlertDialog` (feature/delete-items) keeps its own dim + blur. It is a destructive, blocking step, so a stronger backdrop is fine there.

## Fix 2: Send signed-in users from `/` to `/dashboard`

### Problem

`/` (`src/app/page.tsx`) always renders the landing page. It reads the session only to switch the CTAs to "Open dashboard". Signed-in users have to click through every time they open the app.

### Expected

- **Signed out:** `/` shows the landing page, unchanged.
- **Signed in:** `/` redirects straight to `/dashboard`. The landing page never renders, so there's no flash of marketing content.

### Acceptance criteria

- Opening `/` while signed in lands on `/dashboard`, with a single redirect.
- Opening `/` while signed out shows the landing page, and its metadata, Open Graph image and anchor links still work.
- Signing out still ends on a page a signed-out user can see (landing or sign-in), with no redirect loop.
- The "Back to home" links on the auth pages (`src/app/(auth)/layout.tsx`, `AuthBrandPanel.tsx`) still work for signed-out users.

### Notes

- Do the redirect on the server in `src/app/page.tsx` with `redirect('/dashboard')` from `next/navigation` after `auth()`. Check `node_modules/next/dist/docs/` for the current `redirect` API first. Don't add `/` to the `proxy.ts` matcher: that would run auth on every landing page hit for signed-out visitors as well.
- Once signed-in users never see the landing page, the signed-in branches there can't be reached: the `isSignedIn` / `userInitials` props and "Open dashboard" CTAs in `LandingNavbar`, `Hero` and `FinalCta`, and `initialsOf` in `page.tsx`. Remove them so there's no dead code.
- Out of scope: redirecting signed-in users away from `/sign-in` and `/register`.

## Testing

- Both fixes are UI and routing changes in pages and components, so they don't need new unit tests (component tests are out of scope). If a helper is added in `src/lib/`, it needs tests.
- Verify in the browser with `pnpm ui:check --pages dashboard,items/snippets` (drawer) and `pnpm ui:check --signed-out --pages home` (landing still renders), and check the signed-in `/` redirect by hand.
- `pnpm test` and `pnpm build` must pass.
