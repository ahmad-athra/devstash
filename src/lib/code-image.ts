// Options and helpers for the code image export (src/components/editor/CodeImageDialog.tsx).
// The look of each background and theme lives in globals.css (--code-image-* variables, .code-image-theme-*).

export const CODE_IMAGE_BACKGROUNDS = [
  { id: 'aurora', label: 'Aurora' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'forest', label: 'Forest' },
  { id: 'candy', label: 'Candy' },
  { id: 'midnight', label: 'Midnight' },
  { id: 'graphite', label: 'Graphite' },
  { id: 'transparent', label: 'Transparent' },
] as const;

export const CODE_IMAGE_THEMES = [
  { id: 'dark', label: 'Dark' },
  { id: 'midnight', label: 'Midnight' },
  { id: 'light', label: 'Light' },
] as const;

export const CODE_IMAGE_PADDINGS = [16, 32, 64, 96] as const;
export const CODE_IMAGE_SCALES = [1, 2, 3] as const;
export const CODE_IMAGE_FORMATS = ['png', 'svg'] as const;

export type CodeImageBackground = (typeof CODE_IMAGE_BACKGROUNDS)[number]['id'];
export type CodeImageTheme = (typeof CODE_IMAGE_THEMES)[number]['id'];
export type CodeImagePadding = (typeof CODE_IMAGE_PADDINGS)[number];
export type CodeImageScale = (typeof CODE_IMAGE_SCALES)[number];
export type CodeImageFormat = (typeof CODE_IMAGE_FORMATS)[number];

export interface CodeImageOptions {
  background: CodeImageBackground;
  theme: CodeImageTheme;
  padding: CodeImagePadding;
  scale: CodeImageScale;
  format: CodeImageFormat;
  showWindowControls: boolean;
  showFileName: boolean;
  showLineNumbers: boolean;
}

export const DEFAULT_CODE_IMAGE_OPTIONS: CodeImageOptions = {
  background: 'aurora',
  theme: 'dark',
  padding: 64,
  scale: 2,
  format: 'png',
  showWindowControls: true,
  showFileName: true,
  showLineNumbers: true,
};

// Settings are remembered between exports in localStorage
export const CODE_IMAGE_STORAGE_KEY = 'devstash:code-image-options';

const isOneOf = <T,>(values: readonly T[], value: unknown): value is T => values.includes(value as T);

/** Saved options merged over the defaults; unknown or invalid values are ignored */
export function parseCodeImageOptions(raw: string | null | undefined): CodeImageOptions {
  if (!raw) return { ...DEFAULT_CODE_IMAGE_OPTIONS };
  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return { ...DEFAULT_CODE_IMAGE_OPTIONS };
  }
  if (!saved || typeof saved !== 'object') return { ...DEFAULT_CODE_IMAGE_OPTIONS };

  const s = saved as Record<string, unknown>;
  const d = DEFAULT_CODE_IMAGE_OPTIONS;
  const bool = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);
  return {
    background: isOneOf(CODE_IMAGE_BACKGROUNDS.map((b) => b.id), s.background) ? s.background : d.background,
    theme: isOneOf(CODE_IMAGE_THEMES.map((t) => t.id), s.theme) ? s.theme : d.theme,
    padding: isOneOf(CODE_IMAGE_PADDINGS, s.padding) ? s.padding : d.padding,
    scale: isOneOf(CODE_IMAGE_SCALES, s.scale) ? s.scale : d.scale,
    format: isOneOf(CODE_IMAGE_FORMATS, s.format) ? s.format : d.format,
    showWindowControls: bool(s.showWindowControls, d.showWindowControls),
    showFileName: bool(s.showFileName, d.showFileName),
    showLineNumbers: bool(s.showLineNumbers, d.showLineNumbers),
  };
}

/** Code lines as shown in the image: a single trailing newline doesn't add an empty last line */
export function countCodeLines(code: string): number {
  if (!code) return 1;
  return code.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n').length;
}

function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

/**
 * Download name for the image: the snippet file name without its extension, else the item title,
 * else "code" (e.g. "useDebounce.ts" -> "useDebounce.png", "My Hook" -> "my-hook.png").
 */
export function getCodeImageFileName(
  fileName: string | null | undefined,
  title: string | null | undefined,
  format: CodeImageFormat,
): string {
  const name = (fileName ?? '').trim();
  const fromFile = name
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w.-]+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '');
  const base = fromFile || slugify(title ?? '') || 'code';
  return `${base}.${format}`;
}
