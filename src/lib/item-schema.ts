import { z } from 'zod';
import { isSupportedLanguage } from '@/lib/languages';
import { dedupeTags, MAX_TAGS, MAX_TAG_LENGTH, TAG_TOO_LONG_MESSAGE, TOO_MANY_TAGS_MESSAGE } from '@/lib/tags';

// Trimmed optional text: blank becomes null so the column is cleared
const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((value) => (value ? value : null));

export const MAX_FILE_NAME_LENGTH = 100;
// Characters that aren't allowed in file names on common systems
const INVALID_FILE_NAME_CHARS = /[/\\:*?"<>|]/;
const hasInvalidFileNameChars = (value: string) =>
  INVALID_FILE_NAME_CHARS.test(value) || [...value].some((char) => char.charCodeAt(0) < 32);

// Optional snippet file name (e.g. "useDebounce.ts"), shown in the code editor header and image export
const fileNameField = optionalText
  .refine((value) => value === null || value.length <= MAX_FILE_NAME_LENGTH, `File name must be ${MAX_FILE_NAME_LENGTH} characters or less`)
  .refine((value) => value === null || !hasInvalidFileNameChars(value), 'File name can\'t contain / \\ : * ? " < > |')
  .refine((value) => value === null || !/^\.+$/.test(value), 'Enter a valid file name');

// Payload accepted by the updateItem server action. Omitted (undefined) optional
// fields are left untouched; null or blank clears them.
export const updateItemSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: optionalText.optional(),
  content: optionalText.optional(),
  // The item type isn't known on update, so any supported language is accepted here;
  // createItemSchema checks it against the type. Clients omit an unchanged language.
  language: optionalText
    .refine((value) => value === null || isSupportedLanguage(value), 'Choose a language from the list')
    .optional(),
  fileName: fileNameField.optional(),
  url: z
    .string()
    .trim()
    .nullish()
    .transform((value) => (value ? value : null))
    .pipe(z.url({ message: 'URL must be a valid URL' }).nullable())
    .optional(),
  tags: z
    .array(z.string().trim().min(1, 'Tags cannot be empty').max(MAX_TAG_LENGTH, TAG_TOO_LONG_MESSAGE))
    // Same tag twice (in any case) would collide on the item-tag join table
    .transform(dedupeTags)
    .refine((tags) => tags.length <= MAX_TAGS, TOO_MANY_TAGS_MESSAGE),
});

export type UpdateItemInput = z.input<typeof updateItemSchema>;
export type UpdateItemData = z.output<typeof updateItemSchema>;

const CONTENT_TYPES = new Set(['snippet', 'prompt', 'command', 'note']);
const LANGUAGE_TYPES = new Set(['snippet', 'command']);
const URL_TYPES = new Set(['link']);
const FILE_NAME_TYPES = new Set(['snippet']);

export interface EditableFields {
  content: boolean;
  language: boolean;
  url: boolean;
  fileName: boolean;
}

// Which type-specific fields the edit form shows for an item type
export function getEditableFields(typeName: string): EditableFields {
  const key = typeName.toLowerCase();
  return {
    content: CONTENT_TYPES.has(key),
    language: LANGUAGE_TYPES.has(key),
    url: URL_TYPES.has(key),
    fileName: FILE_NAME_TYPES.has(key),
  };
}

// Edit form state: plain strings for controlled inputs, tags as a list
export interface ItemDraft {
  title: string;
  description: string;
  content: string;
  language: string;
  fileName: string;
  url: string;
  tags: string[];
}

interface DraftSource {
  title: string;
  description?: string;
  content?: string;
  language?: string;
  fileName?: string;
  url?: string;
  tags: { name: string }[];
}

export function createItemDraft(item: DraftSource): ItemDraft {
  return {
    title: item.title,
    description: item.description ?? '',
    content: item.content ?? '',
    language: item.language ?? '',
    fileName: item.fileName ?? '',
    url: item.url ?? '',
    tags: item.tags.map((t) => t.name),
  };
}

// Server action payload: only the fields that apply to the item's type are sent.
// With the original draft, an unchanged language is left out so a legacy value that
// isn't in the language list can be kept as is.
export function buildUpdatePayload(typeName: string, draft: ItemDraft, original?: ItemDraft): UpdateItemInput {
  const fields = getEditableFields(typeName);
  const languageChanged = !original || original.language !== draft.language;
  return {
    title: draft.title,
    description: draft.description,
    tags: draft.tags,
    ...(fields.content && { content: draft.content }),
    ...(fields.language && languageChanged && { language: draft.language }),
    ...(fields.fileName && { fileName: draft.fileName }),
    ...(fields.url && { url: draft.url }),
  };
}

// System types that can be created from the New Item dialog. Files and images are created
// together with their upload by POST /api/items; the others by the createItem action.
export const CREATABLE_ITEM_TYPES = ['snippet', 'prompt', 'command', 'note', 'link', 'file', 'image'] as const;
export type CreatableItemType = (typeof CREATABLE_ITEM_TYPES)[number];

export function isCreatableItemType(value: string): value is CreatableItemType {
  return (CREATABLE_ITEM_TYPES as readonly string[]).includes(value);
}

// Payload for a new item: the edit fields plus the type. A link needs a URL; fields
// that don't apply to the type are ignored by the query. A file / image item's file
// is sent next to this payload to POST /api/items.
export const createItemSchema = updateItemSchema
  .extend({
    type: z.enum(CREATABLE_ITEM_TYPES, { message: 'Choose an item type' }),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'link' && !data.url) {
      ctx.addIssue({ code: 'custom', path: ['url'], message: 'URL is required' });
    }
    if (data.language && getEditableFields(data.type).language && !isSupportedLanguage(data.language, data.type)) {
      ctx.addIssue({ code: 'custom', path: ['language'], message: 'Choose a language from the list' });
    }
  });

export type CreateItemInput = z.input<typeof createItemSchema>;
export type CreateItemData = z.output<typeof createItemSchema>;

export const EMPTY_ITEM_DRAFT: ItemDraft = {
  title: '',
  description: '',
  content: '',
  language: '',
  fileName: '',
  url: '',
  tags: [],
};

// Payload for a new item: only the fields that apply to the type are sent
export function buildCreatePayload(type: CreatableItemType, draft: ItemDraft): CreateItemInput {
  return { type, ...buildUpdatePayload(type, draft) };
}

// Item ids are cuids; anything empty or absurdly long is rejected before hitting the database
export const itemIdSchema = z.string().trim().min(1, 'Item id is required').max(64, 'Invalid item id');

// Field errors for a new item; `file` is the uploaded file of a file / image item
export type CreateItemFieldErrors = Partial<Record<keyof CreateItemInput | 'file', string[]>>;

// Group Zod issues by their top-level field
export function toFieldErrors<K extends string>(issues: z.core.$ZodIssue[]): Partial<Record<K, string[]>> {
  const fieldErrors: Partial<Record<K, string[]>> = {};
  for (const issue of issues) {
    const field = issue.path[0] as K;
    (fieldErrors[field] ??= []).push(issue.message);
  }
  return fieldErrors;
}
