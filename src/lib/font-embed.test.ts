import { describe, expect, it } from 'vitest';
import { extractCssUrls, inlineCssUrls, parseFontFamilies, unicodeRangeIncludes } from './font-embed';

const RULE =
  '@font-face { font-family: "Geist Mono"; src: url("../media/mono.woff2") format("woff2"), url(../media/mono.woff) format("woff"); }';

describe('extractCssUrls', () => {
  it('finds quoted and unquoted urls once each', () => {
    expect(extractCssUrls(RULE)).toEqual(['../media/mono.woff2', '../media/mono.woff']);
    expect(extractCssUrls(`${RULE} ${RULE}`)).toHaveLength(2);
  });

  it('skips data urls', () => {
    expect(extractCssUrls('src: url(data:font/woff2;base64,AAAA)')).toEqual([]);
  });

  it('returns nothing without urls', () => {
    expect(extractCssUrls('@font-face { src: local("Arial"); }')).toEqual([]);
  });
});

describe('inlineCssUrls', () => {
  it('replaces known urls with their data url and keeps the rest', () => {
    const result = inlineCssUrls(RULE, { '../media/mono.woff2': 'data:font/woff2;base64,AAAA' });
    expect(result).toContain('url("data:font/woff2;base64,AAAA") format("woff2")');
    expect(result).toContain('url(../media/mono.woff)');
  });
});

describe('parseFontFamilies', () => {
  it('splits and unquotes a font-family list', () => {
    expect(parseFontFamilies(`"Geist Mono", 'Geist Mono Fallback', monospace`)).toEqual([
      'Geist Mono',
      'Geist Mono Fallback',
      'monospace',
    ]);
  });

  it('returns an empty list for an empty value', () => {
    expect(parseFontFamilies('')).toEqual([]);
  });
});

describe('unicodeRangeIncludes', () => {
  const a = 0x61;

  it('treats a missing range as all characters', () => {
    expect(unicodeRangeIncludes('', a)).toBe(true);
  });

  it('matches ranges and single code points', () => {
    expect(unicodeRangeIncludes('U+0000-00FF, U+0131', a)).toBe(true);
    expect(unicodeRangeIncludes('U+0131', 0x131)).toBe(true);
    expect(unicodeRangeIncludes('u+0100-024F', a)).toBe(false);
  });

  it('supports wildcard ranges', () => {
    expect(unicodeRangeIncludes('U+00??', a)).toBe(true);
    expect(unicodeRangeIncludes('U+04??', a)).toBe(false);
  });

  it('ignores malformed parts', () => {
    expect(unicodeRangeIncludes('U+, nope', a)).toBe(false);
  });
});
