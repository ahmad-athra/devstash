# Fix: API Hardening (Upload Size, Account Deletion, Password Change, Item Actions)

## Overview

A codebase audit (code-scanner, 2026-12-07) found no critical issues, but several endpoints are missing protections that the rest of the app already has. This spec fixes the security-relevant findings. Ownership checks, the download proxy and Markdown / Mermaid rendering were verified as safe and are out of scope.

## Fix 1: Upload size limit can be bypassed

### Problem

`POST /api/items` (`src/app/api/items/route.ts:29-31`) checks `Number(req.headers.get("content-length")) > MAX_REQUEST_SIZE`. A chunked request has no `Content-Length`, so the value is `NaN`, the comparison is `false`, and `req.formData()` buffers the whole body in memory before `validateUploadFile` runs. A signed-in user can send an arbitrarily large body. The `upload` rate limit counts requests, not bytes.

### Expected

Bodies without a valid length, or larger than `MAX_REQUEST_SIZE`, are rejected before being read.

### Acceptance criteria

- Missing, non-numeric or negative `Content-Length` returns `411` with a JSON `{ error }`.
- `Content-Length` above `MAX_REQUEST_SIZE` still returns `413` with the existing `fieldErrors.file` message.
- The body read is capped at `MAX_REQUEST_SIZE` even if the header lies (e.g. read `req.body` through a byte-counting stream and abort with `413` once over the cap, then parse the buffered bytes as form data).
- Put the length check / capped read in a small helper (e.g. `src/lib/request-body.ts`) with unit tests: missing header, `NaN`, negative, over limit, under limit, body longer than its header.
- Normal uploads (image 5 MB, file 10 MB) keep working, including upload progress in the New Item dialog.

## Fix 2: Account deletion leaves files in storage

### Problem

`DELETE /api/user/delete` (`src/app/api/user/delete/route.ts`) deletes the user and the database cascade removes their items, but uploaded files and thumbnails under `users/{userId}/` stay in Filebase. Deleting a single item already removes its files, so account deletion is inconsistent, and user data outlives the account.

### Expected

Deleting an account removes every stored file and thumbnail the user owns.

### Acceptance criteria

- Before deleting the user, load `fileUrl` of their items, keep keys that pass `isStorageKey`, and delete each key plus `getThumbnailKey(key)` with `deleteFiles`.
- A storage failure is logged but does not block account deletion (the user asked to be deleted; orphaned files are logged with the user id for cleanup).
- The logic lives in a testable function (e.g. `deleteUserAccount(userId)` in `src/lib/db/users.ts`), with tests: user with files and thumbnails, user without files, placeholder `fileUrl`s skipped, storage failure still deletes the user.

## Fix 3: Password change and account deletion lack rate limits, validation and the standard response shape

### Problem

- `PATCH /api/user/password` (`src/app/api/user/password/route.ts`) verifies the current password with bcrypt but has no rate limit, so a hijacked session can guess the current password.
- The body is destructured from `req.json()` without Zod. A non-string `newPassword` throws and returns `500`. There is no max length, and bcrypt silently ignores bytes after 72.
- Both `user/*` routes return plain-text errors (`new NextResponse("...")`) instead of JSON `{ success, error }`.

### Expected

Both routes validate input, are rate limited per user and return JSON.

### Acceptance criteria

- New rate limit type `changePassword` in `src/lib/rate-limit.ts` (5 requests / 15 min, key `user:{id}`), applied to `PATCH /api/user/password`; over the limit returns the existing `createRateLimitResponse` `429`.
- `DELETE /api/user/delete` is rate limited too (reuse a strict type, e.g. 3 / hour per user).
- A Zod schema (e.g. `changePasswordSchema` in `src/lib/`) requires `currentPassword` and `newPassword` as strings, `newPassword` 6-72 characters, matching the register rule's minimum. Invalid or malformed JSON returns `400`, never `500`.
- All responses are JSON: `{ success: true }` or `{ success: false, error }` with the same status codes as today.
- `ProfileClient.tsx` reads errors with `res.json()` (currently `res.text()`) and still shows the same messages.
- Tests for the schema, and for the route handlers if they move into a testable helper.

## Fix 4: Item server actions have no rate limit, and `updateItem` skips id validation

### Problem

`createItem`, `updateItem` and `deleteItem` in `src/actions/items.ts` have no rate limit (the upload route does). Tags are a global table written with `connectOrCreate`, so a user can flood it. `updateItem` passes `itemId` to Prisma without `itemIdSchema`, which `deleteItem` uses.

### Acceptance criteria

- New rate limit type `itemWrite` (e.g. 60 requests / minute, key `user:{id}`) checked in all three actions; over the limit returns `{ success: false, error }` with a friendly message (no thrown error).
- `updateItem` validates `itemId` with `itemIdSchema` and returns "Item not found" for an invalid id, like `deleteItem`.
- Tests: rate-limited path for each action (mock `@/lib/rate-limit`) and an invalid id for `updateItem`.

## Fix 5: `getItems` falls back to another user's data

### Problem

`getItems(userId?)` in `src/lib/db/items.ts:30-46` loads the demo user's items, or the first user in the database, when called without a `userId`. Every current caller passes one, but a future call that forgets it would leak another account's items.

### Acceptance criteria

- `userId` is required; the demo / first-user fallback is removed.
- Existing tests are updated and a test confirms the query is always scoped to the given `userId`.

## Fix 6: Download proxy doesn't check that a file key belongs to the owner

### Problem

`isStorageKey` (`src/lib/file-upload.ts:177`) accepts any key under `users/`. Keys are only written by the server today, so this isn't exploitable, but a future bug that stored a client-supplied `fileUrl` would let one user read another's file through `GET /api/items/[id]/file`.

### Acceptance criteria

- `getItemFile` (`src/lib/db/items.ts`) only returns a file whose key starts with `users/{userId}/`; any other key is treated like a missing file (same `404`).
- Regression test: an item owned by user A whose `fileUrl` points at `users/B/...` returns `null`.

## Out of scope

Reported by the same audit, left for separate cleanups:

- Hardcoded hex colors (`bg-[#0f0f12]`, `bg-[#0e0e11]`, inline `#8b5cf6` in `DashboardClient.tsx`) → surface tokens in `globals.css`.
- Large files (`DashboardContext.tsx`, `Sidebar.tsx`, `DashboardClient.tsx`, `CodeImageDialog.tsx`, `ItemCard.tsx`) and loading every item in the workspace layout without pagination.
- Repeated `auth()` / `401` boilerplate across API routes (`requireUser()` helper).

## Testing

- `pnpm test` and `pnpm build` pass.
- `pnpm test:e2e`: existing item CRUD and file upload specs still pass (uploads with a real `Content-Length`).
- Manual: change password (wrong current password, too short, success), delete an account that has uploaded files and confirm its `users/{id}/` prefix is empty in Filebase.
