import { describe, expect, it } from 'vitest';
import { getLanguageIcon, readableBrandColor, relativeLuminance } from './language-icons';
import { COMMAND_LANGUAGES, SNIPPET_LANGUAGES } from './languages';

describe('relativeLuminance', () => {
  it('is 0 for black and 1 for white', () => {
    expect(relativeLuminance('000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1);
  });

  it('returns null for values that are not 6-digit hex', () => {
    expect(relativeLuminance('fff')).toBeNull();
    expect(relativeLuminance('red')).toBeNull();
    expect(relativeLuminance('')).toBeNull();
  });
});

describe('readableBrandColor', () => {
  it('keeps colors that read on a dark background, as lowercase #hex', () => {
    expect(readableBrandColor('3178C6')).toBe('#3178c6');
    expect(readableBrandColor('#F7DF1E')).toBe('#f7df1e');
  });

  it('drops colors too dark for the editor', () => {
    expect(readableBrandColor('000000')).toBeNull();
    expect(readableBrandColor('1a1a1a')).toBeNull();
  });

  it('drops invalid colors', () => {
    expect(readableBrandColor('nope')).toBeNull();
  });
});

describe('getLanguageIcon', () => {
  it('returns the brand logo with its color', () => {
    const icon = getLanguageIcon('typescript');
    expect(icon).toMatchObject({ kind: 'brand', title: 'TypeScript', color: '#3178c6' });
    expect(icon.kind === 'brand' && icon.path.length).toBeGreaterThan(10);
  });

  it('uses the React logo for TSX and JSX', () => {
    expect(getLanguageIcon('tsx')).toMatchObject({ kind: 'brand', title: 'React' });
    expect(getLanguageIcon('JSX')).toMatchObject({ kind: 'brand', title: 'React' });
  });

  it('keeps the logo but no color for brands that are black', () => {
    expect(getLanguageIcon('rust')).toMatchObject({ kind: 'brand', color: null });
  });

  it('uses generic icons for shells, SQL and plain text', () => {
    expect(getLanguageIcon('powershell')).toEqual({ kind: 'generic', icon: 'terminal' });
    expect(getLanguageIcon('cmd')).toEqual({ kind: 'generic', icon: 'terminal' });
    expect(getLanguageIcon('sql')).toEqual({ kind: 'generic', icon: 'database' });
    expect(getLanguageIcon('plaintext')).toEqual({ kind: 'generic', icon: 'text' });
  });

  it('falls back to a code icon for empty and unknown values', () => {
    expect(getLanguageIcon('')).toEqual({ kind: 'generic', icon: 'code' });
    expect(getLanguageIcon(null)).toEqual({ kind: 'generic', icon: 'code' });
    expect(getLanguageIcon('hcl')).toEqual({ kind: 'generic', icon: 'code' });
  });

  it('has an icon for every selectable language', () => {
    for (const { value } of [...SNIPPET_LANGUAGES, ...COMMAND_LANGUAGES]) {
      const icon = getLanguageIcon(value);
      expect(icon.kind === 'brand' || icon.icon !== 'code' || value === 'plaintext').toBe(true);
    }
  });
});
