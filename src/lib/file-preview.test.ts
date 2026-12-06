import { describe, it, expect } from 'vitest';
import {
  FILE_PREVIEW_MAX_BYTES,
  getFilePreview,
  getFileResponseMode,
  isPreviewableSize,
  parseCsv,
} from './file-preview';
import { getStoredMimeType } from './file-upload';

describe('getFilePreview', () => {
  it('maps pdf, markdown and csv', () => {
    expect(getFilePreview('a.pdf')).toEqual({ kind: 'pdf' });
    expect(getFilePreview('a.md')).toEqual({ kind: 'markdown' });
    expect(getFilePreview('a.csv')).toEqual({ kind: 'table' });
  });

  it.each([
    ['a.json', 'json'],
    ['a.yaml', 'yaml'],
    ['a.yml', 'yaml'],
    ['a.xml', 'xml'],
    ['a.toml', 'ini'],
    ['a.ini', 'ini'],
    ['a.txt', 'plaintext'],
  ])('maps %s to code with language %s', (name, language) => {
    expect(getFilePreview(name)).toEqual({ kind: 'code', language });
  });

  it('is case-insensitive on the extension', () => {
    expect(getFilePreview('A.JSON')).toEqual({ kind: 'code', language: 'json' });
    expect(getFilePreview('Report.PDF')).toEqual({ kind: 'pdf' });
  });

  it('returns null for unknown, missing and image extensions', () => {
    expect(getFilePreview('a.sql')).toBeNull();
    expect(getFilePreview('README')).toBeNull();
    expect(getFilePreview(null)).toBeNull();
    expect(getFilePreview(undefined)).toBeNull();
    expect(getFilePreview('a.png')).toBeNull();
    expect(getFilePreview('a.jpg')).toBeNull();
  });
});

describe('isPreviewableSize', () => {
  it('treats unknown sizes as previewable', () => {
    expect(isPreviewableSize(undefined)).toBe(true);
    expect(isPreviewableSize(null)).toBe(true);
    expect(isPreviewableSize(0)).toBe(true);
  });

  it('allows up to the limit and rejects above it', () => {
    expect(isPreviewableSize(FILE_PREVIEW_MAX_BYTES)).toBe(true);
    expect(isPreviewableSize(FILE_PREVIEW_MAX_BYTES + 1)).toBe(false);
  });
});

describe('getFileResponseMode', () => {
  it('always downloads as attachment with the stored type', () => {
    expect(getFileResponseMode('file', 'a.pdf', { download: true, preview: true })).toEqual({
      inline: false,
      contentType: getStoredMimeType('a.pdf'),
    });
    expect(getFileResponseMode('image', 'a.png', { download: true, preview: false })).toEqual({
      inline: false,
      contentType: getStoredMimeType('a.png'),
    });
  });

  it('serves images inline without preview', () => {
    expect(getFileResponseMode('image', 'a.png', { download: false, preview: false })).toEqual({
      inline: true,
      contentType: getStoredMimeType('a.png'),
    });
  });

  it('serves non-image files as attachment without preview', () => {
    expect(getFileResponseMode('file', 'a.pdf', { download: false, preview: false })).toEqual({
      inline: false,
      contentType: getStoredMimeType('a.pdf'),
    });
  });

  it('serves a pdf preview inline as application/pdf', () => {
    expect(getFileResponseMode('file', 'a.pdf', { download: false, preview: true })).toEqual({
      inline: true,
      contentType: 'application/pdf',
    });
  });

  it.each(['a.md', 'a.json', 'a.csv'])('serves %s preview as inline plain text', (name) => {
    expect(getFileResponseMode('file', name, { download: false, preview: true })).toEqual({
      inline: true,
      contentType: 'text/plain; charset=utf-8',
    });
  });

  it('falls back to attachment for unpreviewable extensions', () => {
    expect(getFileResponseMode('file', 'a.sql', { download: false, preview: true }).inline).toBe(false);
    expect(getFileResponseMode('file', 'noext', { download: false, preview: true }).inline).toBe(false);
  });
});

describe('parseCsv', () => {
  it('parses simple rows', () => {
    expect(parseCsv('a,b\n1,2')).toEqual({ rows: [['a', 'b'], ['1', '2']], truncated: false });
  });

  it('handles quoted fields with commas and escaped quotes', () => {
    expect(parseCsv('"a,b","say ""hi"""').rows).toEqual([['a,b', 'say "hi"']]);
  });

  it('keeps newlines inside quotes', () => {
    expect(parseCsv('"line1\nline2",x\ny,z').rows).toEqual([['line1\nline2', 'x'], ['y', 'z']]);
  });

  it('accepts \\r\\n endings and ignores a trailing newline', () => {
    expect(parseCsv('a,b\r\n1,2\r\n').rows).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseCsv('a\n1\n').rows).toEqual([['a'], ['1']]);
  });

  it('strips a BOM', () => {
    expect(parseCsv('﻿a,b').rows).toEqual([['a', 'b']]);
  });

  it('returns no rows for an empty string', () => {
    expect(parseCsv('')).toEqual({ rows: [], truncated: false });
  });

  it('keeps empty fields', () => {
    expect(parseCsv('a,,b').rows).toEqual([['a', '', 'b']]);
    expect(parseCsv('a,b,').rows).toEqual([['a', 'b', '']]);
  });

  it('truncates to maxRows and flags it', () => {
    const result = parseCsv('1\n2\n3\n4', 2);
    expect(result.rows).toEqual([['1'], ['2']]);
    expect(result.truncated).toBe(true);
    expect(parseCsv('1\n2\n3\n', 2).rows).toHaveLength(2);
    expect(parseCsv('1\n2\n3\n', 2).truncated).toBe(true);
  });

  it('is not truncated with exactly maxRows rows', () => {
    expect(parseCsv('1\n2', 2)).toEqual({ rows: [['1'], ['2']], truncated: false });
    expect(parseCsv('1\n2\n', 2).truncated).toBe(false);
  });
});
