import { describe, it, expect } from 'vitest';
import { createContentPreview, CONTENT_PREVIEW_LENGTH } from './item-preview';

describe('createContentPreview', () => {
  it('returns undefined for empty, null or undefined content', () => {
    expect(createContentPreview('')).toBeUndefined();
    expect(createContentPreview(null)).toBeUndefined();
    expect(createContentPreview(undefined)).toBeUndefined();
  });

  it('returns short content unchanged', () => {
    expect(createContentPreview('docker ps -a')).toBe('docker ps -a');
  });

  it('returns content exactly at the limit unchanged', () => {
    const exact = 'a'.repeat(CONTENT_PREVIEW_LENGTH);
    expect(createContentPreview(exact)).toBe(exact);
  });

  it('cuts long content to the limit and adds an ellipsis', () => {
    const preview = createContentPreview('x'.repeat(CONTENT_PREVIEW_LENGTH + 50));
    expect(preview).toBe(`${'x'.repeat(CONTENT_PREVIEW_LENGTH)}…`);
  });

  it('keeps line breaks in multi-line content', () => {
    const code = 'import { useState } from "react";\n\nexport function useThing() {}';
    expect(createContentPreview(code)).toBe(code);
    expect(createContentPreview('line one\nline two\nline three', 12)).toBe('line one\nlin…');
  });

  it('trims trailing whitespace before the ellipsis', () => {
    expect(createContentPreview('abc   def', 6)).toBe('abc…');
  });

  it('never cuts a character in half', () => {
    const emoji = '🔥'.repeat(10); // each is 2 UTF-16 units
    const preview = createContentPreview(emoji, 3);
    expect(preview).toBe('🔥🔥🔥…');
    expect(preview).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });

  it('supports a custom max length', () => {
    expect(createContentPreview('abcdef', 3)).toBe('abc…');
  });
});
