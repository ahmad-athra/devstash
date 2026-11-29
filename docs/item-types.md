# Item Types

> Reference for the 7 system item types in DevStash. Generated from `context/research/item-types-research.md`.
>
> **Sources:** `context/project-overview.md`, `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/mockData.ts`, `src/lib/utils.ts`, `src/components/dashboard/{ItemGrid,ItemDrawer,DynamicIcon}.tsx`
>
> ⚠️ `src/lib/constants.tsx` (listed as a source) **does not exist**. Type config lives in `prisma/seed.ts` (DB source of truth), `src/lib/mockData.ts` (`MOCK_ITEM_TYPES`), and `src/lib/utils.ts` (`mapContentType` / `mapProOnly`).

---

## How Item Types Are Stored

- **`ItemType` model** (`item_types` table): `id`, `name`, `icon` (Lucide icon name as string), `color` (hex), `isSystem`, `userId` (null for system types). Unique on `[name, userId]`.
- System types are seeded by `prisma/seed.ts` (`SYSTEM_TYPES`) with `isSystem: true`, `userId: null`.
- `contentType` and `proOnly` are **not stored on `ItemType`** — they are derived from the type name in `src/lib/utils.ts`:
  - `mapContentType`: `link` → `URL`; `file` / `image` → `FILE`; everything else → `TEXT`
  - `mapProOnly`: `file` / `image` → `true`
- Each `Item` stores its own `contentType` (`ContentType` enum: `TEXT | URL | FILE`, default `TEXT`).
- Icons are rendered by `DynamicIcon`, which looks up the name in `lucide-react` and falls back to `File` if missing.
- Display order (`src/lib/db/itemType.ts`): snippet, prompt, command, note, link, file, image.

---

## Per-Type Reference

| Type      | Icon (Lucide) | Hex       | Color   | Content Type | Tier |
| --------- | ------------- | --------- | ------- | ------------ | ---- |
| `snippet` | `Code`        | `#3b82f6` | Blue    | `TEXT`       | Free |
| `prompt`  | `Sparkles`    | `#8b5cf6` | Purple  | `TEXT`       | Free |
| `command` | `Terminal`    | `#f97316` | Orange  | `TEXT`       | Free |
| `note`    | `StickyNote`  | `#fde047` | Yellow  | `TEXT`       | Free |
| `link`    | `Link`        | `#10b981` | Emerald | `URL`        | Free |
| `file`    | `File`        | `#6b7280` | Gray    | `FILE`       | Pro  |
| `image`   | `Image`       | `#ec4899` | Pink    | `FILE`       | Pro  |

### 1. Snippet
- **Icon / Color:** `Code` · `#3b82f6`
- **Purpose:** Reusable code blocks — hooks, patterns, boilerplates, config.
- **Key fields:** `content` (code), `language` (e.g. `typescript`, `css`, `hcl`, `markdown`).
- **Notes:** Only type with a **Language selector** in the drawer editor. Default language when chosen in the drawer: `typescript`. Target of the AI "Explain Code" feature.

### 2. Prompt
- **Icon / Color:** `Sparkles` · `#8b5cf6`
- **Purpose:** AI prompts, system messages, reusable AI contexts.
- **Key fields:** `content` (prompt text); `language` defaults to `markdown` in the drawer.
- **Notes:** Target of the AI "Prompt Optimizer" feature.

### 3. Command
- **Icon / Color:** `Terminal` · `#f97316`
- **Purpose:** Terminal / shell commands you'd otherwise lose in bash history.
- **Key fields:** `content` (command), `language` (defaults to `bash`).

### 4. Note
- **Icon / Color:** `StickyNote` · `#fde047`
- **Purpose:** Free-form notes, explanations, course notes, docs (markdown).
- **Key fields:** `content`; `language` optional (`plaintext` / `markdown`).
- **Notes:** Fallback type for collection color when no items/default type exist.

### 5. Link
- **Icon / Color:** `Link` · `#10b981`
- **Purpose:** Bookmarks — docs, repos, tools.
- **Key fields:** `url`. (`content` / `language` unused.)

### 6. File (Pro)
- **Icon / Color:** `File` · `#6b7280`
- **Purpose:** Uploaded files — context files, SQL, YAML, configs — stored in Cloudflare R2.
- **Key fields:** `fileUrl` (R2 URL), `fileName`, `fileSize` (bytes).

### 7. Image (Pro)
- **Icon / Color:** `Image` · `#ec4899`
- **Purpose:** Uploaded images — screenshots, mockups, design assets — stored in R2.
- **Key fields:** `fileUrl`, `fileName`, `fileSize`.

---

## Classification: Text vs File vs URL

| Content Type | Types                                 | Field(s) used                     | Tier |
| ------------ | ------------------------------------- | --------------------------------- | ---- |
| `TEXT`       | snippet, prompt, command, note        | `content`, `language`             | Free |
| `URL`        | link                                  | `url`                             | Free |
| `FILE`       | file, image                           | `fileUrl`, `fileName`, `fileSize` | Pro  |

When saving, `ItemDrawer` only persists the fields relevant to the current content type (others are set to `undefined`).

---

## Shared Properties (all types)

From the `Item` model:

- `id`, `title` (required), `description` (optional)
- `contentType`, `itemTypeId` → `ItemType`
- `isFavorite`, `isPinned`
- `userId` (owner), `createdAt`, `updatedAt`
- `tags` (many-to-many via `TagsOnItems`)
- `collections` (many-to-many via `ItemsOnCollections`)

Every type also gets: type-colored card border, type icon badge, tags, favorite/pin toggles, and the AI actions panel in the drawer (Pro-gated).

---

## Display Differences

### Item card (`ItemGrid.tsx`)
- **All:** left border = `itemType.color`; icon badge with color + `${color}15` translucent background.
- **TEXT:** monospace `<pre>` preview of `content` (truncated). Copy button copies `content`.
- **URL:** emerald `ExternalLink` icon + underlined URL. Copy button copies `url`.
- **FILE:** `ImageIcon` (pink) for image, `FileText` (gray) for file; shows `fileName` + formatted `fileSize`. **No copy button.**

### Drawer – view mode (`ItemDrawer.tsx`)
- **TEXT:** syntax-highlighted code block (`highlightCode(content, language)`); language badge shown if not `plaintext`; copy button.
- **URL:** clickable external link (`ExternalLink` icon); copy button.
- **FILE:** file card with `Image` / `File` icon, name, size in KB, and a **Download** button.

### Drawer – edit mode
- **TEXT:** markdown/code textarea. **Language selector shown only for `snippet`.**
- **URL:** URL input with link icon.
- **FILE:** drag-and-drop upload zone (up to 20MB, R2), or attached file row with **Remove**.
- Changing type auto-sets `language`: snippet → `typescript`, command → `bash`, prompt → `markdown`, others → `plaintext`.

### Collections
- Collection card color = color of the **most common item type** in it; if empty, uses `defaultTypeId`, falling back to `note` (`getCollectionThemeColor` in `utils.ts`).

---

## Discrepancies Found

| Topic           | Detail                                                                                                                                                   |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| File icon       | `project-overview.md` config snippet uses `FileText`; seed + mock data use `File`. The card preview uses `FileText` for files regardless.                  |
| CSS tokens      | `--type-*-color` variables are described in `project-overview.md` but are **not defined** in any CSS file — colors are applied inline from `itemType.color`. |
| `constants.tsx` | Referenced as a source but doesn't exist. Type config is duplicated across `seed.ts`, `mockData.ts`, and `utils.ts`.                                     |
| AI buttons      | "Explain Code" and "Optimize Prompt" show for **all** types, not just snippet/prompt.                                                                      |
| Image color     | The card preview uses the hard-coded Tailwind `text-pink-400` for images instead of `itemType.color`.                                                     |

