import {
  siC,
  siCplusplus,
  siCss,
  siDocker,
  siDotnet,
  siFishshell,
  siGnubash,
  siGo,
  siGraphql,
  siHtml5,
  siJavascript,
  siJson,
  siKotlin,
  siMarkdown,
  siOpenjdk,
  siPhp,
  siPython,
  siReact,
  siRuby,
  siRust,
  siSwift,
  siTypescript,
  siYaml,
  siZsh,
  type SimpleIcon,
} from 'simple-icons';

// Icon shown beside a language in the code editor header and the code image export.
// Brand logos come from simple-icons (24x24 path); languages without one get a generic icon.

export type GenericLanguageIcon = 'terminal' | 'database' | 'code' | 'text';

export type LanguageIconData =
  | { kind: 'brand'; title: string; path: string; color: string | null }
  | { kind: 'generic'; icon: GenericLanguageIcon };

const BRAND_ICONS: Record<string, SimpleIcon> = {
  typescript: siTypescript,
  javascript: siJavascript,
  tsx: siReact,
  jsx: siReact,
  python: siPython,
  go: siGo,
  rust: siRust,
  java: siOpenjdk,
  csharp: siDotnet,
  c: siC,
  cpp: siCplusplus,
  php: siPhp,
  ruby: siRuby,
  swift: siSwift,
  kotlin: siKotlin,
  html: siHtml5,
  css: siCss,
  json: siJson,
  yaml: siYaml,
  markdown: siMarkdown,
  bash: siGnubash,
  zsh: siZsh,
  fish: siFishshell,
  dockerfile: siDocker,
  graphql: siGraphql,
};

const GENERIC_ICONS: Record<string, GenericLanguageIcon> = {
  shell: 'terminal',
  powershell: 'terminal',
  cmd: 'terminal',
  sql: 'database',
  plaintext: 'text',
};

// Below this relative luminance a brand color (e.g. Rust or Markdown black) disappears on the dark editor
const MIN_LUMINANCE = 0.08;

/** WCAG relative luminance of a "RRGGBB" / "#RRGGBB" color, or null when it isn't a 6-digit hex */
export function relativeLuminance(hex: string): number | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const channel = parseInt(match[1].slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** "#rrggbb" brand color if it reads on a dark background, else null (use the neutral text color) */
export function readableBrandColor(hex: string): string | null {
  const luminance = relativeLuminance(hex);
  if (luminance === null || luminance < MIN_LUMINANCE) return null;
  return `#${hex.replace('#', '').toLowerCase()}`;
}

export function getLanguageIcon(language: string | null | undefined): LanguageIconData {
  const key = (language ?? '').trim().toLowerCase();
  const brand = BRAND_ICONS[key];
  if (brand) return { kind: 'brand', title: brand.title, path: brand.path, color: readableBrandColor(brand.hex) };
  return { kind: 'generic', icon: GENERIC_ICONS[key] ?? 'code' };
}
