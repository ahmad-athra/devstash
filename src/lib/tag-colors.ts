// Number of --color-tag-N tokens defined in src/app/globals.css
export const TAG_COLOR_COUNT = 10;

// Stable palette index for a tag name, case- and whitespace-insensitive,
// so the same tag gets the same color everywhere it appears.
export function getTagColorIndex(name: string): number {
  const key = name.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % TAG_COLOR_COUNT;
}

// CSS color value for a tag, e.g. "var(--color-tag-3)"
export function getTagColor(name: string): string {
  return `var(--color-tag-${getTagColorIndex(name)})`;
}
