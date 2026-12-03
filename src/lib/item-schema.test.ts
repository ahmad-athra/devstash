import { describe, it, expect } from 'vitest';
import {
  updateItemSchema,
  parseTagInput,
  getEditableFields,
  createItemDraft,
  buildUpdatePayload,
  itemIdSchema,
  createItemSchema,
  buildCreatePayload,
  isCreatableItemType,
  EMPTY_ITEM_DRAFT,
  type ItemDraft,
} from './item-schema';

describe('updateItemSchema', () => {
  it('trims the title and accepts a minimal payload', () => {
    const result = updateItemSchema.parse({ title: '  Hello  ', tags: [] });
    expect(result.title).toBe('Hello');
    expect(result.tags).toEqual([]);
  });

  it.each(['', '   '])('rejects blank title %j with "Title is required"', (title) => {
    const result = updateItemSchema.safeParse({ title, tags: [] });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].message).toBe('Title is required');
  });

  it('trims description, content and language', () => {
    const result = updateItemSchema.parse({
      title: 't',
      description: '  d ',
      content: '  c ',
      language: ' ts ',
      tags: [],
    });
    expect(result).toMatchObject({ description: 'd', content: 'c', language: 'ts' });
  });

  it('turns blank or null optional text into null', () => {
    const result = updateItemSchema.parse({
      title: 't',
      description: '   ',
      content: null,
      language: '',
      tags: [],
    });
    expect(result.description).toBeNull();
    expect(result.content).toBeNull();
    expect(result.language).toBeNull();
  });

  it('leaves omitted optional fields undefined', () => {
    const result = updateItemSchema.parse({ title: 't', tags: [] });
    expect(result.description).toBeUndefined();
    expect(result.content).toBeUndefined();
    expect(result.language).toBeUndefined();
    expect(result.url).toBeUndefined();
  });

  it('keeps a valid url, trimmed', () => {
    const result = updateItemSchema.parse({ title: 't', url: ' https://example.com/a ', tags: [] });
    expect(result.url).toBe('https://example.com/a');
  });

  it.each(['', '   ', null])('turns blank url %j into null', (url) => {
    expect(updateItemSchema.parse({ title: 't', url, tags: [] }).url).toBeNull();
  });

  it('rejects an invalid url with a clear message', () => {
    const result = updateItemSchema.safeParse({ title: 't', url: 'not a url', tags: [] });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].message).toBe('URL must be a valid URL');
  });

  it('trims and de-duplicates tags', () => {
    const result = updateItemSchema.parse({ title: 't', tags: [' react ', 'react', 'hooks'] });
    expect(result.tags).toEqual(['react', 'hooks']);
  });

  it('rejects empty tags', () => {
    const result = updateItemSchema.safeParse({ title: 't', tags: ['ok', '  '] });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].message).toBe('Tags cannot be empty');
  });

  it('requires tags to be present', () => {
    expect(updateItemSchema.safeParse({ title: 't' }).success).toBe(false);
  });
});

describe('parseTagInput', () => {
  it('splits on commas, trims and drops empties', () => {
    expect(parseTagInput('react, hooks,, state ')).toEqual(['react', 'hooks', 'state']);
  });

  it('removes duplicates', () => {
    expect(parseTagInput('a, b, a')).toEqual(['a', 'b']);
  });

  it('returns an empty array for blank input', () => {
    expect(parseTagInput('')).toEqual([]);
    expect(parseTagInput(' , ,')).toEqual([]);
  });
});

describe('getEditableFields', () => {
  it.each([
    ['snippet', { content: true, language: true, url: false }],
    ['command', { content: true, language: true, url: false }],
    ['prompt', { content: true, language: false, url: false }],
    ['note', { content: true, language: false, url: false }],
    ['link', { content: false, language: false, url: true }],
    ['file', { content: false, language: false, url: false }],
    ['image', { content: false, language: false, url: false }],
    ['unknown', { content: false, language: false, url: false }],
  ])('%s', (type, expected) => {
    expect(getEditableFields(type)).toEqual(expected);
  });

  it('is case-insensitive', () => {
    expect(getEditableFields('Snippet')).toEqual({ content: true, language: true, url: false });
    expect(getEditableFields('LINK').url).toBe(true);
  });
});

describe('createItemDraft', () => {
  it('maps missing optional values to empty strings and joins tags', () => {
    expect(
      createItemDraft({ title: 'T', tags: [{ name: 'a' }, { name: 'b' }] }),
    ).toEqual({ title: 'T', description: '', content: '', language: '', url: '', tags: 'a, b' });
  });

  it('copies provided values', () => {
    expect(
      createItemDraft({
        title: 'T',
        description: 'D',
        content: 'C',
        language: 'ts',
        url: 'https://x.io',
        tags: [],
      }),
    ).toEqual({
      title: 'T',
      description: 'D',
      content: 'C',
      language: 'ts',
      url: 'https://x.io',
      tags: '',
    });
  });
});

describe('buildUpdatePayload', () => {
  const draft: ItemDraft = {
    title: 'T',
    description: 'D',
    content: 'C',
    language: 'ts',
    url: 'https://x.io',
    tags: 'a, b, a',
  };

  it('includes content and language for snippets, not url', () => {
    expect(buildUpdatePayload('snippet', draft)).toEqual({
      title: 'T',
      description: 'D',
      tags: ['a', 'b'],
      content: 'C',
      language: 'ts',
    });
  });

  it('includes content only for prompts and notes', () => {
    for (const type of ['prompt', 'note']) {
      const payload = buildUpdatePayload(type, draft);
      expect(payload).toHaveProperty('content', 'C');
      expect(payload).not.toHaveProperty('language');
      expect(payload).not.toHaveProperty('url');
    }
  });

  it('includes content and language for commands', () => {
    const payload = buildUpdatePayload('command', draft);
    expect(payload).toHaveProperty('content');
    expect(payload).toHaveProperty('language');
  });

  it('includes only url for links (case-insensitive)', () => {
    const payload = buildUpdatePayload('Link', draft);
    expect(payload).toHaveProperty('url', 'https://x.io');
    expect(payload).not.toHaveProperty('content');
    expect(payload).not.toHaveProperty('language');
  });

  it('sends only title, description and tags for file types', () => {
    expect(Object.keys(buildUpdatePayload('file', draft)).sort()).toEqual([
      'description',
      'tags',
      'title',
    ]);
  });
});

describe('itemIdSchema', () => {
  it('accepts and trims a normal id', () => {
    expect(itemIdSchema.parse('  cm1abc123  ')).toBe('cm1abc123');
  });

  it('rejects empty and whitespace-only ids', () => {
    expect(itemIdSchema.safeParse('').success).toBe(false);
    expect(itemIdSchema.safeParse('   ').success).toBe(false);
  });

  it('rejects ids longer than 64 characters', () => {
    expect(itemIdSchema.safeParse('x'.repeat(65)).success).toBe(false);
    expect(itemIdSchema.safeParse('x'.repeat(64)).success).toBe(true);
  });
});

describe('isCreatableItemType', () => {
  it('accepts the five text / link system types', () => {
    for (const type of ['snippet', 'prompt', 'command', 'note', 'link']) {
      expect(isCreatableItemType(type)).toBe(true);
    }
  });

  it('rejects upload types, unknown names and other casing', () => {
    expect(isCreatableItemType('file')).toBe(false);
    expect(isCreatableItemType('image')).toBe(false);
    expect(isCreatableItemType('widget')).toBe(false);
    expect(isCreatableItemType('Snippet')).toBe(false);
    expect(isCreatableItemType('')).toBe(false);
  });
});

describe('createItemSchema', () => {
  it('parses a valid snippet, trimming and deduping', () => {
    const parsed = createItemSchema.parse({
      type: 'snippet',
      title: '  Hook ',
      description: ' ',
      content: 'const x = 1;',
      language: ' ts ',
      tags: [' react ', 'react', 'hooks'],
    });

    expect(parsed).toEqual({
      type: 'snippet',
      title: 'Hook',
      description: null,
      content: 'const x = 1;',
      language: 'ts',
      tags: ['react', 'hooks'],
    });
  });

  it('requires a type', () => {
    const result = createItemSchema.safeParse({ title: 'x', tags: [] });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ['type'], message: 'Choose an item type' });
  });

  it('rejects file and image types', () => {
    expect(createItemSchema.safeParse({ type: 'file', title: 'x', tags: [] }).success).toBe(false);
    expect(createItemSchema.safeParse({ type: 'image', title: 'x', tags: [] }).success).toBe(false);
  });

  it('requires a title', () => {
    const result = createItemSchema.safeParse({ type: 'note', title: '   ', tags: [] });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ['title'], message: 'Title is required' });
  });

  it('requires a URL for links (missing or blank)', () => {
    for (const url of [undefined, '', '   ']) {
      const result = createItemSchema.safeParse({ type: 'link', title: 'Docs', url, tags: [] });
      expect(result.success).toBe(false);
      expect(result.error?.issues).toEqual([
        expect.objectContaining({ path: ['url'], message: 'URL is required' }),
      ]);
    }
  });

  it('rejects an invalid link URL', () => {
    const result = createItemSchema.safeParse({ type: 'link', title: 'Docs', url: 'not a url', tags: [] });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ['url'], message: 'URL must be a valid URL' });
  });

  it('accepts a link with a valid URL', () => {
    const parsed = createItemSchema.parse({ type: 'link', title: 'Docs', url: ' https://nextjs.org ', tags: [] });
    expect(parsed.url).toBe('https://nextjs.org');
  });

  it('does not require a URL for non-link types', () => {
    expect(createItemSchema.safeParse({ type: 'prompt', title: 'P', tags: [] }).success).toBe(true);
  });
});

describe('buildCreatePayload', () => {
  const draft: ItemDraft = {
    title: 'T',
    description: 'D',
    content: 'C',
    language: 'L',
    url: 'https://x.dev',
    tags: 'a, b, a',
  };

  it('sends content and language for a snippet, not the URL', () => {
    expect(buildCreatePayload('snippet', draft)).toEqual({
      type: 'snippet',
      title: 'T',
      description: 'D',
      content: 'C',
      language: 'L',
      tags: ['a', 'b'],
    });
  });

  it('sends only content for a note', () => {
    expect(buildCreatePayload('note', draft)).toEqual({
      type: 'note',
      title: 'T',
      description: 'D',
      content: 'C',
      tags: ['a', 'b'],
    });
  });

  it('sends only the URL for a link', () => {
    expect(buildCreatePayload('link', draft)).toEqual({
      type: 'link',
      title: 'T',
      description: 'D',
      url: 'https://x.dev',
      tags: ['a', 'b'],
    });
  });

  it('builds an empty-tags payload from the empty draft', () => {
    expect(buildCreatePayload('prompt', EMPTY_ITEM_DRAFT)).toEqual({
      type: 'prompt',
      title: '',
      description: '',
      content: '',
      tags: [],
    });
  });
});
