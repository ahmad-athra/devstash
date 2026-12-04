import { describe, it, expect } from 'vitest';
import {
  updateItemSchema,
  getEditableFields,
  createItemDraft,
  buildUpdatePayload,
  itemIdSchema,
  createItemSchema,
  buildCreatePayload,
  isCreatableItemType,
  EMPTY_ITEM_DRAFT,
  type ItemDraft,
  MAX_FILE_NAME_LENGTH,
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
      language: ' typescript ',
      tags: [],
    });
    expect(result).toMatchObject({ description: 'd', content: 'c', language: 'typescript' });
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

describe('updateItemSchema tags', () => {
  it('drops case-insensitive duplicates, keeping the first spelling', () => {
    expect(updateItemSchema.parse({ title: 't', tags: ['React', ' react ', 'hooks'] }).tags).toEqual(['React', 'hooks']);
  });

  it('rejects a tag longer than 30 characters', () => {
    const result = updateItemSchema.safeParse({ title: 't', tags: ['x'.repeat(31)] });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].message).toBe('Tags can be at most 30 characters');
  });

  it('accepts 20 tags and rejects 21', () => {
    const tags = Array.from({ length: 21 }, (_, i) => `t${i}`);
    expect(updateItemSchema.safeParse({ title: 't', tags: tags.slice(0, 20) }).success).toBe(true);
    const result = updateItemSchema.safeParse({ title: 't', tags });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].message).toBe('An item can have at most 20 tags');
  });

  it('counts the limit after removing duplicates', () => {
    const tags = [...Array.from({ length: 20 }, (_, i) => `t${i}`), 'T0'];
    expect(updateItemSchema.safeParse({ title: 't', tags }).success).toBe(true);
  });
});

describe('updateItemSchema language', () => {
  it.each(['typescript', 'bash', 'zsh', 'plaintext'])('accepts supported language %s', (language) => {
    expect(updateItemSchema.parse({ title: 't', language, tags: [] }).language).toBe(language);
  });

  it('rejects a language outside the list', () => {
    const result = updateItemSchema.safeParse({ title: 't', language: 'klingon', tags: [] });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['language']);
      expect(result.error.issues[0].message).toBe('Choose a language from the list');
    }
  });

  it('still clears the language with a blank value', () => {
    expect(updateItemSchema.parse({ title: 't', language: '', tags: [] }).language).toBeNull();
  });
});

describe('updateItemSchema fileName', () => {
  const parse = (fileName: unknown) => updateItemSchema.safeParse({ title: 't', tags: [], fileName });
  const message = (fileName: unknown) => {
    const result = parse(fileName);
    return result.success ? null : result.error.issues[0]?.message;
  };

  it('accepts and trims a normal file name', () => {
    expect(updateItemSchema.parse({ title: 't', tags: [], fileName: '  useDebounce.ts ' }).fileName).toBe('useDebounce.ts');
    expect(parse('Dockerfile').success).toBe(true);
    expect(parse('.env.local').success).toBe(true);
    expect(parse('my file (1).tsx').success).toBe(true);
  });

  it('clears the file name with a blank or null value and leaves it alone when omitted', () => {
    expect(updateItemSchema.parse({ title: 't', tags: [], fileName: '   ' }).fileName).toBeNull();
    expect(updateItemSchema.parse({ title: 't', tags: [], fileName: null }).fileName).toBeNull();
    expect(updateItemSchema.parse({ title: 't', tags: [] }).fileName).toBeUndefined();
  });

  it('rejects path separators and reserved characters', () => {
    for (const name of ['src/app.ts', 'a\b.ts', 'c:app.ts', 'what?.ts', 'a*b', '<x>.ts', 'a|b', 'say"hi".ts']) {
      expect(message(name)).toMatch(/File name can't contain/);
    }
  });

  it('rejects control characters', () => {
    expect(message('bad\u0007name.ts')).toMatch(/File name can't contain/);
    expect(message('tab\tname.ts')).toMatch(/File name can't contain/);
  });

  it('rejects names made only of dots', () => {
    expect(message('.')).toBe('Enter a valid file name');
    expect(message('..')).toBe('Enter a valid file name');
  });

  it('caps the length', () => {
    expect(parse('a'.repeat(MAX_FILE_NAME_LENGTH)).success).toBe(true);
    expect(message('a'.repeat(MAX_FILE_NAME_LENGTH + 1))).toMatch(/characters or less/);
  });
});

describe('getEditableFields', () => {
  it.each([
    ['snippet', { content: true, language: true, url: false, fileName: true }],
    ['command', { content: true, language: true, url: false, fileName: false }],
    ['prompt', { content: true, language: false, url: false, fileName: false }],
    ['note', { content: true, language: false, url: false, fileName: false }],
    ['link', { content: false, language: false, url: true, fileName: false }],
    ['file', { content: false, language: false, url: false, fileName: false }],
    ['image', { content: false, language: false, url: false, fileName: false }],
    ['unknown', { content: false, language: false, url: false, fileName: false }],
  ])('%s', (type, expected) => {
    expect(getEditableFields(type)).toEqual(expected);
  });

  it('is case-insensitive', () => {
    expect(getEditableFields('Snippet')).toEqual({ content: true, language: true, url: false, fileName: true });
    expect(getEditableFields('LINK').url).toBe(true);
  });
});

describe('createItemDraft', () => {
  it('maps missing optional values to empty strings and lists tag names', () => {
    expect(
      createItemDraft({ title: 'T', tags: [{ name: 'a' }, { name: 'b' }] }),
    ).toEqual({ title: 'T', description: '', content: '', language: '', fileName: '', url: '', tags: ['a', 'b'] });
  });

  it('copies provided values', () => {
    expect(
      createItemDraft({
        title: 'T',
        description: 'D',
        content: 'C',
        language: 'ts',
        fileName: 'app.ts',
        url: 'https://x.io',
        tags: [],
      }),
    ).toEqual({
      title: 'T',
      description: 'D',
      content: 'C',
      language: 'ts',
      fileName: 'app.ts',
      url: 'https://x.io',
      tags: [],
    });
  });
});

describe('buildUpdatePayload with the original draft', () => {
  const original: ItemDraft = { title: 'T', description: '', content: 'C', language: 'hcl', fileName: '', url: '', tags: [] };

  it('leaves out an unchanged language so a legacy value is kept', () => {
    expect(buildUpdatePayload('snippet', { ...original, title: 'New' }, original)).not.toHaveProperty('language');
  });

  it('sends a changed language', () => {
    expect(buildUpdatePayload('snippet', { ...original, language: 'go' }, original)).toHaveProperty('language', 'go');
  });

  it('sends a cleared language', () => {
    expect(buildUpdatePayload('snippet', { ...original, language: '' }, original)).toHaveProperty('language', '');
  });
});

describe('buildUpdatePayload', () => {
  const draft: ItemDraft = {
    title: 'T',
    description: 'D',
    content: 'C',
    language: 'ts',
    fileName: 'app.ts',
    url: 'https://x.io',
    tags: ['a', 'b'],
  };

  it('includes content, language and file name for snippets, not url', () => {
    expect(buildUpdatePayload('snippet', draft)).toEqual({
      title: 'T',
      description: 'D',
      tags: ['a', 'b'],
      content: 'C',
      language: 'ts',
      fileName: 'app.ts',
    });
  });

  it('sends the file name for snippets only', () => {
    for (const type of ['command', 'prompt', 'note', 'link']) {
      expect(buildUpdatePayload(type, draft)).not.toHaveProperty('fileName');
    }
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
      language: ' typescript ',
      tags: [' react ', 'react', 'hooks'],
    });

    expect(parsed).toEqual({
      type: 'snippet',
      title: 'Hook',
      description: null,
      content: 'const x = 1;',
      language: 'typescript',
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

  it('rejects a snippet language for a command', () => {
    const result = createItemSchema.safeParse({ type: 'command', title: 'C', language: 'typescript', tags: [] });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toHaveLength(1);
      expect(result.error.issues[0]).toMatchObject({ path: ['language'], message: 'Choose a language from the list' });
    }
  });

  it('rejects a shell-only language for a snippet', () => {
    expect(createItemSchema.safeParse({ type: 'snippet', title: 'S', language: 'cmd', tags: [] }).success).toBe(false);
  });

  it('accepts a shell for a command', () => {
    expect(createItemSchema.safeParse({ type: 'command', title: 'C', language: 'zsh', tags: [] }).success).toBe(true);
  });

  it('ignores the language list for types without a language', () => {
    expect(createItemSchema.safeParse({ type: 'note', title: 'N', language: 'cmd', tags: [] }).success).toBe(true);
  });
});

describe('buildCreatePayload', () => {
  const draft: ItemDraft = {
    title: 'T',
    description: 'D',
    content: 'C',
    language: 'L',
    fileName: 'app.ts',
    url: 'https://x.dev',
    tags: ['a', 'b'],
  };

  it('sends content, language and file name for a snippet, not the URL', () => {
    expect(buildCreatePayload('snippet', draft)).toEqual({
      type: 'snippet',
      title: 'T',
      description: 'D',
      content: 'C',
      language: 'L',
      fileName: 'app.ts',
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
