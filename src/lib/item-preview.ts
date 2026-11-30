// Max characters of content sent to the browser for a card preview
export const CONTENT_PREVIEW_LENGTH = 200;

// Start of an item's content for list / card views. Cuts by characters (code points),
// so emoji and other multi-unit characters are never split, and adds "…" when cut.
export function createContentPreview(
  content: string | null | undefined,
  maxLength: number = CONTENT_PREVIEW_LENGTH
): string | undefined {
  if (!content) return undefined;
  const chars = Array.from(content);
  if (chars.length <= maxLength) return content;
  return `${chars.slice(0, maxLength).join('').trimEnd()}…`;
}
