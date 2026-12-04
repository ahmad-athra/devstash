import { describe, expect, it } from 'vitest';
import {
  CODE_IMAGE_BACKGROUNDS,
  DEFAULT_CODE_IMAGE_OPTIONS,
  countCodeLines,
  getCodeImageFileName,
  parseCodeImageOptions,
} from './code-image';

describe('parseCodeImageOptions', () => {
  it('returns the defaults when nothing is saved', () => {
    expect(parseCodeImageOptions(null)).toEqual(DEFAULT_CODE_IMAGE_OPTIONS);
    expect(parseCodeImageOptions(undefined)).toEqual(DEFAULT_CODE_IMAGE_OPTIONS);
    expect(parseCodeImageOptions('')).toEqual(DEFAULT_CODE_IMAGE_OPTIONS);
  });

  it('returns a copy, not the shared defaults object', () => {
    expect(parseCodeImageOptions(null)).not.toBe(DEFAULT_CODE_IMAGE_OPTIONS);
  });

  it('restores valid saved options', () => {
    const saved = {
      background: 'ocean',
      theme: 'light',
      padding: 32,
      scale: 3,
      format: 'svg',
      showWindowControls: false,
      showFileName: false,
      showLineNumbers: false,
    };
    expect(parseCodeImageOptions(JSON.stringify(saved))).toEqual(saved);
  });

  it('falls back per field for invalid values and keeps the valid ones', () => {
    const parsed = parseCodeImageOptions(
      JSON.stringify({ background: 'neon', theme: 'light', padding: 50, scale: '2', format: 'gif', showLineNumbers: 'no' }),
    );
    expect(parsed).toEqual({ ...DEFAULT_CODE_IMAGE_OPTIONS, theme: 'light' });
  });

  it('ignores malformed JSON and non-object values', () => {
    expect(parseCodeImageOptions('{not json')).toEqual(DEFAULT_CODE_IMAGE_OPTIONS);
    expect(parseCodeImageOptions('42')).toEqual(DEFAULT_CODE_IMAGE_OPTIONS);
    expect(parseCodeImageOptions('null')).toEqual(DEFAULT_CODE_IMAGE_OPTIONS);
  });

  it('defaults to a background that exists', () => {
    expect(CODE_IMAGE_BACKGROUNDS.map((b) => b.id)).toContain(DEFAULT_CODE_IMAGE_OPTIONS.background);
  });
});

describe('countCodeLines', () => {
  it('counts lines', () => {
    expect(countCodeLines('a\nb\nc')).toBe(3);
  });

  it('ignores one trailing newline', () => {
    expect(countCodeLines('a\nb\n')).toBe(2);
    expect(countCodeLines('a\n\n')).toBe(2);
  });

  it('handles Windows line endings', () => {
    expect(countCodeLines('a\r\nb\r\n')).toBe(2);
  });

  it('is one line for empty code', () => {
    expect(countCodeLines('')).toBe(1);
  });
});

describe('getCodeImageFileName', () => {
  it('uses the file name without its extension', () => {
    expect(getCodeImageFileName('useDebounce.ts', 'Debounce hook', 'png')).toBe('useDebounce.png');
    expect(getCodeImageFileName('app.config.js', null, 'svg')).toBe('app.config.svg');
  });

  it('keeps a dotfile name usable', () => {
    expect(getCodeImageFileName('.env', null, 'png')).toBe('code.png');
    expect(getCodeImageFileName('Dockerfile', null, 'png')).toBe('Dockerfile.png');
  });

  it('replaces unsafe characters in the file name', () => {
    expect(getCodeImageFileName('my file (1).ts', null, 'png')).toBe('my-file-1.png');
  });

  it('falls back to the slugified title', () => {
    expect(getCodeImageFileName('', 'React 19: Server Components!', 'png')).toBe('react-19-server-components.png');
    expect(getCodeImageFileName(null, 'Crème brûlée', 'svg')).toBe('creme-brulee.svg');
  });

  it('caps long titles', () => {
    const name = getCodeImageFileName(null, 'word '.repeat(40), 'png');
    expect(name.length).toBeLessThanOrEqual(64);
    expect(name).not.toMatch(/-\.png$/);
  });

  it('falls back to "code" when there is nothing usable', () => {
    expect(getCodeImageFileName(null, null, 'png')).toBe('code.png');
    expect(getCodeImageFileName('  ', '!!!', 'svg')).toBe('code.svg');
  });
});
