import { describe, it, expect } from 'vitest';
import {
  COMMAND_LANGUAGES,
  SNIPPET_LANGUAGES,
  getLanguageLabel,
  getLanguageOptions,
  isSupportedLanguage,
} from './languages';

describe('language lists', () => {
  it.each([
    ['snippet', SNIPPET_LANGUAGES],
    ['command', COMMAND_LANGUAGES],
  ])('%s values are unique lowercase ids', (_, list) => {
    const values = list.map((o) => o.value);
    expect(new Set(values).size).toBe(values.length);
    for (const value of values) expect(value).toBe(value.toLowerCase());
  });
});

describe('getLanguageOptions', () => {
  it('returns the list for snippets and commands (case-insensitive)', () => {
    expect(getLanguageOptions('Snippet')).toBe(SNIPPET_LANGUAGES);
    expect(getLanguageOptions('command')).toBe(COMMAND_LANGUAGES);
  });

  it('returns an empty list for types without a language', () => {
    expect(getLanguageOptions('note')).toEqual([]);
  });
});

describe('isSupportedLanguage', () => {
  it('checks against the type list', () => {
    expect(isSupportedLanguage('typescript', 'snippet')).toBe(true);
    expect(isSupportedLanguage('typescript', 'command')).toBe(false);
    expect(isSupportedLanguage('zsh', 'command')).toBe(true);
    expect(isSupportedLanguage('zsh', 'snippet')).toBe(false);
  });

  it('accepts any listed language without a type', () => {
    expect(isSupportedLanguage('typescript')).toBe(true);
    expect(isSupportedLanguage('cmd')).toBe(true);
    expect(isSupportedLanguage('klingon')).toBe(false);
  });

  it('is exact: stored values are lowercase ids', () => {
    expect(isSupportedLanguage('TypeScript')).toBe(false);
  });
});

describe('getLanguageLabel', () => {
  it('returns the display label', () => {
    expect(getLanguageLabel('csharp')).toBe('C#');
    expect(getLanguageLabel('TYPESCRIPT')).toBe('TypeScript');
  });

  it('returns unknown legacy values as stored', () => {
    expect(getLanguageLabel('hcl')).toBe('hcl');
  });
});
