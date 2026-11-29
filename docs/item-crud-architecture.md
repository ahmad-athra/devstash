# Item CRUD Architecture

> Unified CRUD architecture for all 7 DevStash item types (`snippet`, `prompt`, `command`, `note`, `link`, `file`, `image`). Generated from `context/research/item-crud-research.md`.
>
> **Sources:** `context/project-overview.md`, `context/coding-standards.md`, `docs/item-types.md`, `prisma/schema.prisma`, `src/lib/db/items.ts`, `src/lib/db/itemType.ts`, `src/lib/db/collections.ts`, `src/lib/utils.ts`, `src/app/(workspace)/layout.tsx`, `src/app/(workspace)/WorkspaceShellClient.tsx`, `src/app/(workspace)/items/[type]/page.tsx`, `src/app/(workspace)/items/[type]/ItemTypeClient.tsx`, `src/context/DashboardContext.tsx`, `src/components/dashboard/{ItemDrawer,ItemGrid,DynamicIcon,ConfirmationModal}.tsx`

---

## Current Codebase State vs. Target CRUD Design

> [!IMPORTANT]
> **What exists in the codebase right now:**
> - **Read queries (`src/lib/db/`)**: Implemented and connected to Neon PostgreSQL via Prisma (`getItems`, `getItemTypes`, `getCollections`). Called directly from the Server Component `src/app/(workspace)/layout.tsx`.
> - **Dynamic route (`src/app/(workspace)/items/[type]/page.tsx`)**: Implemented and rendering `ItemTypeClient.tsx` for all 7 item types.
> - **Shared UI components (`ItemGrid.tsx`, `ItemDrawer.tsx`, `DynamicIcon.tsx`, `ConfirmationModal.tsx`)**: Implemented with type-adaptive rendering and form inputs.
> - **Mutations (Create / Update / Delete / Pin / Favorite)**: Currently **client-state only** inside `src/context/DashboardContext.tsx` (`handleSaveItem`, `handleDeleteItem`, `handleToggleItemFavorite`, `handleToggleItemPin` only call `setItems` and `setCollections` in React state — changes are not persisted to PostgreSQL yet).
> - **Server Actions (`src/actions/`)**: Only `src/actions/auth.ts` (`signInWithGithub`) exists today. **A single unified Server Action file (`src/actions/items.ts`) is the planned mutation layer.**
> - **Prompt sources note**: `docs/content-types.md` is located at `docs/item-types.md`, and `src/lib/constants.tsx` does not exist (item type mappings live in `src/lib/utils.ts`, `src/lib/db/itemType.ts`, and `prisma/seed.ts`).

---

## 1. File Structure

```text
src/
├── actions/
│   ├── auth.ts                               # Existing: signInWithGithub
│   └── items.ts                              # Planned: Unified mutations (createItem, updateItem, deleteItem, toggleItemFavorite, toggleItemPin)
├── lib/
│   ├── prisma.ts                             # Existing: PrismaClient singleton with @prisma/adapter-pg
│   ├── utils.ts                              # Existing: mapItem, mapItemType, mapContentType, mapProOnly
│   └── db/
│       ├── items.ts                          # Existing: getItems(userId?) — fetches all user items with relations
│       ├── itemType.ts                       # Existing: getItemTypes() — fetches & sorts the 7 system item types
│       └── collections.ts                    # Existing: getCollections(userId?) — fetches collections with items
├── app/
│   └── (workspace)/
│       ├── layout.tsx                        # Existing Server Component: auth() + parallel getCollections/getItems/getItemTypes
│       ├── WorkspaceShellClient.tsx          # Existing Client shell: renders Sidebar, Header, ItemDrawer, Modals
│       └── items/
│           └── [type]/
│               ├── page.tsx                  # Existing Server Component: awaits params.type, renders ItemTypeClient
│               └── ItemTypeClient.tsx        # Existing Client Component: header + ItemGrid for filteredItems
├── components/
│   └── dashboard/
│       ├── ItemGrid.tsx                      # Existing: Shared card grid adapting preview/actions by contentType & itemType
│       ├── ItemDrawer.tsx                    # Existing: Shared view/create/edit drawer adapting fields by itemTypeKey & contentType
│       ├── DynamicIcon.tsx                   # Existing: Resolves Lucide icon component from ItemType.icon string
│       └── ConfirmationModal.tsx             # Existing: Confirmation dialog triggered via DashboardContext
├── context/
│   └── DashboardContext.tsx                  # Existing: Holds items/collections/itemTypes state, URL-derived filter, & CRUD handlers
└── types/
    └── dashboard.ts                          # Existing: ContentType, ItemType, Tag, Item, Collection, User interfaces
```

### Architecture Data Flow

```mermaid
flowchart LR
    subgraph Server["Server Layer (Queries & Routes)"]
        LAYOUT["src/app/(workspace)/layout.tsx"]
        PAGE["src/app/(workspace)/items/[type]/page.tsx"]
        DB["src/lib/db/items.ts<br/>src/lib/db/itemType.ts<br/>src/lib/db/collections.ts"]
        PRISMA[("Neon PostgreSQL")]
    end

    subgraph Client["Client Layer (Shared UI & State)"]
        CTX["DashboardContext.tsx"]
        CLIENT_PAGE["ItemTypeClient.tsx"]
        GRID["ItemGrid.tsx"]
        DRAWER["ItemDrawer.tsx"]
    end

    subgraph Actions["Mutation Layer (Single Action File)"]
        ACT["src/actions/items.ts<br/>createItem / updateItem / deleteItem<br/>toggleItemFavorite / toggleItemPin"]
    end

    LAYOUT -->|"Promise.all()"| DB
    DB --> PRISMA
    LAYOUT -->|"initialItems, initialItemTypes, initialCollections"| CTX
    PAGE -->|"typeParam"| CLIENT_PAGE
    CTX -->|"filteredItems"| CLIENT_PAGE
    CLIENT_PAGE --> GRID
    CTX --> DRAWER
    DRAWER -->|"onSave / onDelete"| CTX
    GRID -->|"onItemSelect / onTogglePin / onToggleFavorite"| CTX
    CTX -.->|"Server Action calls"| ACT
    ACT -.->|"Zod validation + Prisma mutations"| PRISMA
```

---

## 2. Queries (`src/lib/db/`) vs. Mutations (`src/actions/items.ts`)

### Read Queries (`src/lib/db/` — Called Directly from Server Components)

Per `context/coding-standards.md`, Server Components fetch data directly via `src/lib/db/` helpers:

1. **`getItems(userId?: string): Promise<Item[]>` (`src/lib/db/items.ts`)**:
   - Queries `prisma.item.findMany({ where: { userId }, include: { itemType: true, tags: { include: { tag: true } }, collections: { include: { collection: true } } }, orderBy: { createdAt: 'desc' } })`.
   - Transforms each database record into the unified UI `Item` shape via `mapItem(dbItem)` in `src/lib/utils.ts`.
2. **`getItemTypes(): Promise<ItemType[]>` (`src/lib/db/itemType.ts`)**:
   - Queries `prisma.itemType.findMany({ where: { isSystem: true } })`, maps with `mapItemType`, and sorts into canonical order: `['snippet', 'prompt', 'command', 'note', 'link', 'file', 'image']`.
3. **`getCollections(userId?: string): Promise<Collection[]>` (`src/lib/db/collections.ts`)**:
   - Queries user collections and their associated items in a single query for sidebar counts and collection filtering.

### Unified Mutations (`src/actions/items.ts` — Called from Client Components)

All item mutations across all 7 types belong in a single Server Action file (`src/actions/items.ts`) following the coding standards:
- **Session verification**: Calls `await auth()` and rejects unauthenticated requests.
- **Zod input validation**: Validates a single unified payload discriminated by `contentType` (`TEXT | URL | FILE`):
  - Shared fields: `title` (required), `description` (optional), `itemTypeName` (`snippet` | `prompt` | `command` | `note` | `link` | `file` | `image`), `contentType`, `isFavorite`, `isPinned`, `tags` (string array of tag names), `collectionIds` (string array).
  - `TEXT` fields: `content`, `language`.
  - `URL` fields: `url` (`z.string().url()`).
  - `FILE` fields: `fileUrl`, `fileName`, `fileSize`.
- **Tier limit enforcement**: Checks `SystemTierLimit` (`maxItems` on create, `fileUpload` when `contentType === 'FILE'`).
- **Action functions**:
  - `createItem(input)`: Resolves the `ItemType` row by name, creates the `Item` row, connects/creates `Tag` rows via `TagsOnItems`, connects `ItemsOnCollections`, and returns `{ success: true, data: mapItem(created) }`.
  - `updateItem(id, input)`: Verifies ownership (`userId`), updates `Item` scalar fields, replaces `TagsOnItems` and `ItemsOnCollections` join records in a transaction, and returns `{ success: true, data: mapItem(updated) }`.
  - `deleteItem(id)`: Verifies ownership (`userId`) and deletes the `Item` (join records in `TagsOnItems` and `ItemsOnCollections` cascade automatically via `onDelete: Cascade` in `prisma/schema.prisma`).
  - `toggleItemFavorite(id, isFavorite)` & `toggleItemPin(id, isPinned)`: Lightweight ownership-checked partial updates.
- **Return signature**: All actions return `{ success: boolean, data?: T, error?: string }` inside `try/catch` blocks and call `revalidatePath('/dashboard')` / `revalidatePath('/items/[type]', 'page')`.

---

## 3. How `/items/[type]` Routing Works

1. **Workspace Layout (`src/app/(workspace)/layout.tsx`)**:
   - Verifies authentication on the server via `await auth()`, redirecting to `/sign-in` if unauthenticated.
   - Executes `Promise.all([getCollections(userId), getItems(userId), getItemTypes()])`.
   - Hydrates `<DashboardProvider initialCollections={collections} initialItems={items} initialItemTypes={itemTypes}>`.

2. **Single Dynamic Route (`src/app/(workspace)/items/[type]/page.tsx`)**:
   - Handles all 7 plural route slugs: `/items/snippets`, `/items/prompts`, `/items/commands`, `/items/notes`, `/items/links`, `/items/files`, `/items/images`.
   - Awaits `params: Promise<{ type: string }>` (Next.js 16 async params convention) and passes `typeParam={resolvedParams.type}` to `<ItemTypeClient />`.

3. **Plural ↔ Singular Type Mapping (`src/context/DashboardContext.tsx`)**:
   - Route URLs are plural (`snippets`), while `ItemType.name` in PostgreSQL is singular (`snippet`).
   - `pluralToSingularType(plural)` normalizes the URL slug to the singular DB type name (`snippets` → `snippet`).
   - `singularToPluralType(singular)` converts a singular type name to its plural URL slug when navigating (`setActiveFilter({ type: 'type', value })` → `router.push('/items/' + plural)`).

4. **Pathname-Derived Filter (`src/context/DashboardContext.tsx`)**:
   - `activeFilter` is derived via `useMemo` from `usePathname()`, `useParams()`, and `useSearchParams()`:
     ```ts
     if (pathname.startsWith('/items/')) {
       const typeParam = params?.type as string;
       if (typeParam) {
         return { type: 'type', value: pluralToSingularType(typeParam) };
       }
     }
     ```
   - `filteredItems` filters `items` where `i.itemType.name === activeFilter.value`, applies `searchQuery` matching (against `title`, `description`, `content`, `tags`, and `itemType.name`), and sorts pinned items first (`isPinned` desc, then `createdAt` desc).

5. **Client Page Component (`src/app/(workspace)/items/[type]/ItemTypeClient.tsx`)**:
   - Reads `filteredItems`, `handleOpenItemDetailDrawer`, `handleToggleItemFavorite`, and `handleToggleItemPin` from `useDashboardContext()`.
   - Renders the `/dashboard` back button, pluralized type badge (`{singularType}s`), and `<ItemGrid />`.

---

## 4. Where Type-Specific Logic Lives

Type-specific presentation and form behavior live **exclusively in shared UI components** (`ItemDrawer.tsx`, `ItemGrid.tsx`, and mapping helpers in `src/lib/utils.ts`), never in separate routes or separate Server Actions.

### Mapping Helpers (`src/lib/utils.ts`)

- `mapContentType(typeName)`: Maps `'link'` → `'URL'`, `'file' | 'image'` → `'FILE'`, and `'snippet' | 'prompt' | 'command' | 'note'` → `'TEXT'`.
- `mapProOnly(typeName)`: Maps `'file' | 'image'` → `true`, all other types → `false`.

### Shared Component Type Adaptation Matrix

| Behavior | Component & Location | How It Adapts by Type |
| :--- | :--- | :--- |
| **Type Icon & Color Accent** | `ItemGrid.tsx` (lines 64–83), `ItemDrawer.tsx` (lines 254–287), `DynamicIcon.tsx` | Applies `item.itemType.color` to card left borders (`borderLeftColor`), icon badge backgrounds (`${color}15`), and drawer headers; resolves `item.itemType.icon` dynamically via `<DynamicIcon />`. |
| **Default Language Selection** | `ItemDrawer.tsx` (`handleItemTypeChange`, lines 117–134) | Selecting a type sets `contentType` from `selectedType.contentType` and auto-selects `language`: `snippet` → `'typescript'`, `command` → `'bash'`, `prompt` → `'markdown'`, others → `'plaintext'`. |
| **Language Dropdown Visibility** | `ItemDrawer.tsx` (lines 615–638) | Rendered **only** when `itemTypeKey === 'snippet'`. |
| **Editor Input Switching** | `ItemDrawer.tsx` (lines 641–710) | Switches on `contentType`:<br/>• `TEXT`: monospace `<textarea>` for code/markdown<br/>• `URL`: `<input type="url">` with `LinkIcon`<br/>• `FILE`: drag-and-drop upload zone (up to 20MB) or attached file bar with Remove button |
| **Payload Sanitization on Save** | `ItemDrawer.tsx` (`handleSave`, lines 136–166) | Clears unused fields to `undefined` based on `contentType` (`content` & `language` only for `TEXT`; `url` only for `URL`; `fileName` & `fileSize` only for `FILE`). |
| **Card Content Preview** | `ItemGrid.tsx` (lines 119–144) | Switches on `item.contentType`:<br/>• `TEXT`: `<pre className="truncate">{item.content}</pre>`<br/>• `URL`: emerald `ExternalLink` icon + underlined `item.url`<br/>• `FILE`: `ImageIcon` (when `item.itemType.name === 'image'`) or `FileText` (for `file`), `item.fileName`, and `formatBytes(item.fileSize)` |
| **Card Copy Action** | `ItemGrid.tsx` (lines 23–31, 167–177) | Shown only for `TEXT` (copies `item.content`) and `URL` (copies `item.url`). Hidden for `FILE` items. |
| **Drawer View Mode Preview** | `ItemDrawer.tsx` (lines 371–423) | Switches on `contentType`:<br/>• `TEXT`: language badge (when not `plaintext`), Copy button, and syntax-highlighted `<pre><code>` via `highlightCode(content, language)`<br/>• `URL`: Copy button + external `<a>` link with `ExternalLink` icon<br/>• `FILE`: file card showing `Image` or `File` icon, `fileName`, size in KB, and a `Download` button |
| **Pro Gating in Type Picker** | `ItemDrawer.tsx` (lines 556–586) | Uses `type.proOnly` (`true` for `file` and `image`) to disable the type button when `!proMode` and display a `PRO` / `🔒` badge. |

---

## 5. Component Responsibilities

| File | Server / Client | Responsibilities |
| :--- | :--- | :--- |
| `src/app/(workspace)/layout.tsx` | Server Component | Authenticates session (`auth()`), runs parallel Prisma queries (`getCollections`, `getItems`, `getItemTypes`), and wraps the workspace in `SessionProvider`, `DashboardProvider`, and `WorkspaceShellClient`. |
| `src/app/(workspace)/WorkspaceShellClient.tsx` | Client Component | Renders the persistent workspace shell: `Sidebar`, `Header`, main content area (`{children}`), `ItemDrawer`, `CollectionModal`, and `ConfirmationModal`. |
| `src/app/(workspace)/items/[type]/page.tsx` | Server Component | Single dynamic route entry for `/items/[type]`. Awaits `params.type` and renders `ItemTypeClient`. |
| `src/app/(workspace)/items/[type]/ItemTypeClient.tsx` | Client Component | Renders the `/dashboard` back button, active plural type badge, and `<ItemGrid />` bound to `filteredItems` and item action handlers from `DashboardContext`. |
| `src/context/DashboardContext.tsx` | Client Context | Holds `items`, `collections`, and `itemTypes` state hydrated from the server; derives `activeFilter` from the URL; computes `filteredItems` and `filteredCollections`; manages drawer/modal/confirmation state; and exposes CRUD handlers (`handleSaveItem`, `handleDeleteItem`, `handleToggleItemFavorite`, `handleToggleItemPin`). |
| `src/components/dashboard/ItemGrid.tsx` | Client Component | Renders the responsive 3-column card grid (`md:grid-cols-2 xl:grid-cols-3`), adapting the card preview and copy button by `contentType` and `itemType.name`, and wiring pin, favorite, copy, and selection callbacks. |
| `src/components/dashboard/ItemDrawer.tsx` | Client Component | Slide-out drawer for viewing (`activeTab === 'view'`), creating (`item === null`), and editing (`activeTab === 'edit'`) items across all 7 types, plus Pro AI assistant actions (`Explain Code`, `Suggest Tags`, `AI Summary`, `Optimize Prompt`). |
| `src/components/dashboard/DynamicIcon.tsx` | Client Component | Resolves a Lucide icon component dynamically from `ItemType.icon` string name with fallback to `Icons.File`. |
| `src/components/dashboard/ConfirmationModal.tsx` | Client Component | Renders confirmation modals queued via `DashboardContext.confirmDialog` before executing create, update, delete, favorite, or pin operations. |
| `src/lib/db/items.ts` | Server Utility | Fetches all `Item` records for the current user from PostgreSQL with `itemType`, `tags`, and `collections` relations and maps them via `mapItem`. |
| `src/actions/items.ts` *(Planned)* | Server Action | Single unified mutation module for `createItem`, `updateItem`, `deleteItem`, `toggleItemFavorite`, and `toggleItemPin` across all 7 item types using Zod validation and Prisma. |
