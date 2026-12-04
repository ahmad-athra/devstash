// Helpers for the MarkdownEditor (src/components/editor/MarkdownEditor.tsx).
// Kept free of React and Mermaid imports so they can be unit tested without a browser.

/** Item types whose content is written in Markdown and shown in the Markdown editor */
export const MARKDOWN_EDITOR_TYPES = ['note', 'prompt'] as const;

export type MarkdownEditorTab = 'write' | 'preview';

export function isMarkdownEditorType(typeName: string | undefined | null): boolean {
  return (MARKDOWN_EDITOR_TYPES as readonly string[]).includes((typeName ?? '').toLowerCase());
}

/** Tabs the editor offers: read-only shows the preview only, edit mode writes and previews */
export function getMarkdownEditorTabs(readOnly: boolean): MarkdownEditorTab[] {
  return readOnly ? ['preview'] : ['write', 'preview'];
}

// ─── Fullscreen split view ──────────────────────────────────────────────────

/** Share of the width the write pane takes in the fullscreen split view */
export const SPLIT_DEFAULT = 0.5;
export const SPLIT_MIN = 0.2;
export const SPLIT_MAX = 0.8;
/** Keyboard step of the split handle */
export const SPLIT_STEP = 0.05;

export function clampSplitRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) return SPLIT_DEFAULT;
  return Math.min(Math.max(ratio, SPLIT_MIN), SPLIT_MAX);
}

/** Split ratio for a pointer at clientX over a container starting at `left` and `width` wide */
export function splitRatioFromPointer(clientX: number, left: number, width: number): number {
  if (!(width > 0)) return SPLIT_DEFAULT;
  return clampSplitRatio((clientX - left) / width);
}

/** Split ratio after a key press on the handle, or null when the key doesn't move it */
export function nextSplitRatio(current: number, key: string): number | null {
  switch (key) {
    case 'ArrowLeft':
      return clampSplitRatio(current - SPLIT_STEP);
    case 'ArrowRight':
      return clampSplitRatio(current + SPLIT_STEP);
    case 'Home':
      return SPLIT_MIN;
    case 'End':
      return SPLIT_MAX;
    default:
      return null;
  }
}

// ─── Mermaid ────────────────────────────────────────────────────────────────

/** Minimal shape of a hast node, as react-markdown passes it to custom components */
export interface MarkdownAstNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: MarkdownAstNode[];
}

const MERMAID_CLASS = 'language-mermaid';

function textOf(node: MarkdownAstNode): string {
  if (node.type === 'text') return node.value ?? '';
  return (node.children ?? []).map(textOf).join('');
}

/** Diagram source of a ```mermaid fenced block (the `pre` node), or null for any other block */
export function getMermaidSource(pre: MarkdownAstNode | undefined): string | null {
  const code = pre?.children?.find((child) => child.type === 'element' && child.tagName === 'code');
  const className = code?.properties?.className;
  const classes = Array.isArray(className) ? className : typeof className === 'string' ? className.split(' ') : [];
  if (!code || !classes.includes(MERMAID_CLASS)) return null;
  return textOf(code).replace(/\n$/, '');
}

/** Valid, unique DOM id for a Mermaid render, built from a React useId value */
export function toMermaidId(reactId: string, count: number): string {
  return `mermaid-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}-${count}`;
}

const MERMAID_ERROR_MAX = 160;

/**
 * One-line summary of a Mermaid error. Parse errors span several lines
 * ("Parse error on line 3:", the source line, a caret, "Expecting ..."): keep the first and the last.
 */
export function formatMermaidError(message: string): string {
  const lines = message.split('\n').map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) return 'Invalid diagram';
  const summary = lines.length > 1 && /^parse error/i.test(lines[0]) ? `${lines[0]} ${lines[lines.length - 1]}` : lines[0];
  return summary.length > MERMAID_ERROR_MAX ? `${summary.slice(0, MERMAID_ERROR_MAX - 1)}…` : summary;
}
