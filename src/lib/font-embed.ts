// @font-face CSS with fonts inlined as data URLs, for html-to-image's `fontEmbedCSS` option.
// html-to-image would otherwise scan every stylesheet, including cross-origin ones (Monaco's CDN CSS)
// that the browser won't let it read, and log errors for each export.

/** url(...) references in a CSS text, unquoted and skipping data: URLs */
export function extractCssUrls(cssText: string): string[] {
  const urls = new Set<string>();
  for (const match of cssText.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
    const url = match[2].trim();
    if (url && !url.startsWith('data:')) urls.add(url);
  }
  return [...urls];
}

/** Replace each url(...) whose value is a key of `dataUrls` with its data URL */
export function inlineCssUrls(cssText: string, dataUrls: Record<string, string>): string {
  return cssText.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (whole, _quote: string, url: string) => {
    const dataUrl = dataUrls[url.trim()];
    return dataUrl ? `url("${dataUrl}")` : whole;
  });
}

/** Font family names from a CSS font-family list, unquoted ("'Geist Mono', monospace" -> ["Geist Mono", "monospace"]) */
export function parseFontFamilies(fontFamily: string): string[] {
  return fontFamily
    .split(',')
    .map((name) => name.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
}

/** Whether a CSS unicode-range ("U+0000-00FF, U+0131, U+4??") includes a code point; no range means all */
export function unicodeRangeIncludes(range: string, codePoint: number): boolean {
  if (!range.trim()) return true;
  return range.split(',').some((part) => {
    const value = part.trim().replace(/^u\+/i, '');
    if (!value) return false;
    const [start, end] = value.includes('?')
      ? [value.replace(/\?/g, '0'), value.replace(/\?/g, 'F')]
      : value.split('-');
    const from = parseInt(start, 16);
    const to = end === undefined ? from : parseInt(end, 16);
    return Number.isFinite(from) && Number.isFinite(to) && codePoint >= from && codePoint <= to;
  });
}

// Only the Latin subset is embedded; other scripts fall back to system fonts in the image
const LATIN_SAMPLE = 'a'.codePointAt(0)!;

function sameOriginFontFaces(): CSSFontFaceRule[] {
  const rules: CSSFontFaceRule[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    if (sheet.href && new URL(sheet.href, location.href).origin !== location.origin) continue;
    let cssRules: CSSRuleList;
    try {
      cssRules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of Array.from(cssRules)) {
      if (rule instanceof CSSFontFaceRule) rules.push(rule);
    }
  }
  return rules;
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

const cache = new Map<string, Promise<string>>();

/**
 * Same-origin @font-face rules (the app's next/font fonts) for the given families, Latin subset,
 * with their files inlined. Cached per family list for the page's lifetime.
 */
export function getAppFontEmbedCSS(families: string[]): Promise<string> {
  const wanted = new Set(families.map((name) => name.toLowerCase()));
  const key = [...wanted].sort().join('|');
  const existing = cache.get(key);
  if (existing) return existing;

  const result = (async () => {
    const dataUrlCache = new Map<string, Promise<string | null>>();
    const fetchDataUrl = (absoluteUrl: string) => {
      if (!dataUrlCache.has(absoluteUrl)) {
        dataUrlCache.set(
          absoluteUrl,
          fetch(absoluteUrl)
            .then((response) => (response.ok ? response.blob().then(toDataUrl) : null))
            // A font that can't be fetched falls back to the next font in the stack
            .catch(() => null),
        );
      }
      return dataUrlCache.get(absoluteUrl)!;
    };

    const rules = await Promise.all(
      sameOriginFontFaces()
        .filter((rule) => {
          const [family] = parseFontFamilies(rule.style.getPropertyValue('font-family'));
          return (
            family !== undefined &&
            wanted.has(family.toLowerCase()) &&
            unicodeRangeIncludes(rule.style.getPropertyValue('unicode-range'), LATIN_SAMPLE)
          );
        })
        .map(async (rule) => {
          // url(...) in a stylesheet is relative to that stylesheet, not the page
          const base = rule.parentStyleSheet?.href ?? location.href;
          const dataUrls: Record<string, string> = {};
          await Promise.all(
            extractCssUrls(rule.cssText).map(async (url) => {
              const dataUrl = await fetchDataUrl(new URL(url, base).href);
              if (dataUrl) dataUrls[url] = dataUrl;
            }),
          );
          return inlineCssUrls(rule.cssText, dataUrls);
        }),
    );
    return rules.join('\n');
  })().catch((error) => {
    cache.delete(key);
    throw error;
  });
  cache.set(key, result);
  return result;
}
