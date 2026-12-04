import { describe, expect, it } from 'vitest';
import {
  EDITOR_MAX_HEIGHT,
  EDITOR_MIN_HEIGHT,
  buildMonacoTheme,
  clampEditorHeight,
  estimateEditorHeight,
  isCodeEditorType,
  toMonacoLanguage,
} from './code-editor';
import { COMMAND_LANGUAGES, SNIPPET_LANGUAGES } from './languages';

describe('isCodeEditorType', () => {
  it('is true for snippets and commands, in any case', () => {
    expect(isCodeEditorType('snippet')).toBe(true);
    expect(isCodeEditorType('command')).toBe(true);
    expect(isCodeEditorType('Snippet')).toBe(true);
  });

  it('is false for other types and missing values', () => {
    for (const type of ['note', 'prompt', 'link', 'file', 'image', '']) {
      expect(isCodeEditorType(type)).toBe(false);
    }
    expect(isCodeEditorType(undefined)).toBe(false);
    expect(isCodeEditorType(null)).toBe(false);
  });
});

describe('toMonacoLanguage', () => {
  it('maps stored values that Monaco names differently', () => {
    expect(toMonacoLanguage('tsx')).toBe('typescript');
    expect(toMonacoLanguage('jsx')).toBe('javascript');
    expect(toMonacoLanguage('bash')).toBe('shell');
    expect(toMonacoLanguage('zsh')).toBe('shell');
    expect(toMonacoLanguage('fish')).toBe('shell');
    expect(toMonacoLanguage('cmd')).toBe('bat');
  });

  it('passes through ids Monaco already knows, trimmed and lowercased', () => {
    expect(toMonacoLanguage('typescript')).toBe('typescript');
    expect(toMonacoLanguage('  Python ')).toBe('python');
  });

  it('falls back to plaintext for empty values', () => {
    expect(toMonacoLanguage('')).toBe('plaintext');
    expect(toMonacoLanguage(undefined)).toBe('plaintext');
    expect(toMonacoLanguage(null)).toBe('plaintext');
  });

  it('falls back to plaintext for ids Monaco does not register', () => {
    expect(toMonacoLanguage('cobol-ish', ['typescript', 'plaintext'])).toBe('plaintext');
    expect(toMonacoLanguage('tsx', ['typescript'])).toBe('typescript');
  });

  it('maps every selectable language to a non-empty id', () => {
    for (const { value } of [...SNIPPET_LANGUAGES, ...COMMAND_LANGUAGES]) {
      expect(toMonacoLanguage(value)).toMatch(/^[a-z]+$/);
    }
  });
});

describe('clampEditorHeight', () => {
  it('follows the content between min and max', () => {
    expect(clampEditorHeight(200)).toBe(200);
  });

  it('caps at the max height so the editor scrolls', () => {
    expect(clampEditorHeight(5000)).toBe(EDITOR_MAX_HEIGHT);
    expect(EDITOR_MAX_HEIGHT).toBe(400);
  });

  it('never goes below the min height', () => {
    expect(clampEditorHeight(5)).toBe(EDITOR_MIN_HEIGHT);
    expect(clampEditorHeight(5, 160)).toBe(160);
  });

  it('rounds fractional heights and handles non-finite input', () => {
    expect(clampEditorHeight(123.6)).toBe(124);
    expect(clampEditorHeight(Number.NaN, 160)).toBe(160);
  });
});

describe('estimateEditorHeight', () => {
  it('counts lines times line height plus padding', () => {
    expect(estimateEditorHeight('a\nb\nc', 19, 24)).toBe(3 * 19 + 24);
  });

  it('treats empty content as one line and respects the min', () => {
    expect(estimateEditorHeight('', 19, 24)).toBe(EDITOR_MIN_HEIGHT + 3);
    expect(estimateEditorHeight('', 19, 24, 160)).toBe(160);
  });

  it('caps long content at the max height', () => {
    expect(estimateEditorHeight('x\n'.repeat(500), 19, 24)).toBe(EDITOR_MAX_HEIGHT);
  });
});

describe('buildMonacoTheme', () => {
  const vars: Record<string, string> = {
    '--color-code-keyword': ' #ff7b72 ',
    '--color-code-comment': '#71717a',
    '--color-code-string': 'oklch(70% 0.1 250)',
    '--color-code-editor-scrollbar': '#3f3f4699',
  };
  const theme = buildMonacoTheme((name) => vars[name] ?? '');

  it('extends the dark base theme', () => {
    expect(theme.base).toBe('vs-dark');
    expect(theme.inherit).toBe(true);
  });

  it('turns hex variables into token rules without the "#"', () => {
    expect(theme.rules).toContainEqual({ token: 'keyword', foreground: 'ff7b72' });
    expect(theme.rules).toContainEqual({ token: 'comment', foreground: '71717a', fontStyle: 'italic' });
  });

  it('skips missing and non-hex values', () => {
    expect(theme.rules.some((r) => r.token === 'string')).toBe(false);
    expect(theme.rules.some((r) => r.token === 'number')).toBe(false);
  });

  it('keeps the editor background transparent and applies chrome colors', () => {
    expect(theme.colors['editor.background']).toBe('#00000000');
    expect(theme.colors['scrollbarSlider.background']).toBe('#3f3f4699');
    expect(theme.colors['editor.foreground']).toBeUndefined();
  });
});
