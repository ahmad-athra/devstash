// Helpers for the Monaco-based CodeEditor (src/components/editor/CodeEditor.tsx).
// Kept free of Monaco imports so they can be unit tested without a browser.

/** Item types whose content is edited and shown in the code editor */
export const CODE_EDITOR_TYPES = ['snippet', 'command'] as const;

export const EDITOR_MAX_HEIGHT = 400;
export const EDITOR_MIN_HEIGHT = 40;
/** Room for a few lines while typing in edit mode */
export const EDITOR_MIN_EDIT_HEIGHT = 160;

export const MONACO_THEME = 'devstash-dark';

export function isCodeEditorType(typeName: string | undefined | null): boolean {
  return (CODE_EDITOR_TYPES as readonly string[]).includes((typeName ?? '').toLowerCase());
}

// Stored language values (see languages.ts) that differ from Monaco's language ids
const MONACO_LANGUAGE_ALIASES: Record<string, string> = {
  tsx: 'typescript',
  jsx: 'javascript',
  bash: 'shell',
  sh: 'shell',
  zsh: 'shell',
  fish: 'shell',
  cmd: 'bat',
  yml: 'yaml',
  md: 'markdown',
  'c#': 'csharp',
  'c++': 'cpp',
  text: 'plaintext',
};

/** Monaco language id for a stored item language; empty / unknown values fall back to plaintext */
export function toMonacoLanguage(language: string | undefined | null, knownIds?: readonly string[]): string {
  const value = (language ?? '').trim().toLowerCase();
  if (!value) return 'plaintext';
  const id = MONACO_LANGUAGE_ALIASES[value] ?? value;
  if (knownIds && !knownIds.includes(id)) return 'plaintext';
  return id;
}

/** Editor height that follows its content, between min and max (the editor scrolls past max) */
export function clampEditorHeight(
  contentHeight: number,
  min: number = EDITOR_MIN_HEIGHT,
  max: number = EDITOR_MAX_HEIGHT,
): number {
  if (!Number.isFinite(contentHeight)) return min;
  return Math.round(Math.min(Math.max(contentHeight, min), max));
}

/** Height before Monaco has measured itself, so the layout doesn't jump when it loads */
export function estimateEditorHeight(content: string, lineHeight: number, padding: number, min?: number): number {
  const lines = content ? content.split('\n').length : 1;
  return clampEditorHeight(lines * lineHeight + padding, min);
}

export interface MonacoThemeData {
  base: 'vs-dark';
  inherit: boolean;
  rules: { token: string; foreground: string; fontStyle?: string }[];
  colors: Record<string, string>;
}

// Token colors come from the same CSS variables as the Prism highlighting (globals.css)
const TOKEN_VARIABLES: [token: string, variable: string, fontStyle?: string][] = [
  ['comment', '--color-code-comment', 'italic'],
  ['keyword', '--color-code-keyword'],
  ['string', '--color-code-string'],
  ['number', '--color-code-number'],
  ['operator', '--color-code-operator'],
  ['delimiter', '--color-code-punctuation'],
  ['type', '--color-code-class-name'],
  ['type.identifier', '--color-code-class-name'],
  ['variable', '--color-code-variable'],
  ['identifier', '--color-code-operator'],
  ['tag', '--color-code-keyword'],
  ['attribute.name', '--color-code-function'],
  ['attribute.value', '--color-code-string'],
  ['key', '--color-code-class-name'],
];

// Editor chrome; the editor background is transparent so the surrounding surface shows through
const COLOR_VARIABLES: [key: string, variable: string][] = [
  ['editor.foreground', '--color-code-operator'],
  ['editorLineNumber.foreground', '--color-code-editor-line-number'],
  ['editorLineNumber.activeForeground', '--color-code-editor-line-number-active'],
  ['editorCursor.foreground', '--color-code-editor-cursor'],
  ['editor.selectionBackground', '--color-code-editor-selection'],
  ['editor.inactiveSelectionBackground', '--color-code-editor-selection-inactive'],
  ['editor.lineHighlightBackground', '--color-code-editor-line-highlight'],
  ['editorIndentGuide.background1', '--color-code-editor-indent-guide'],
  ['scrollbarSlider.background', '--color-code-editor-scrollbar'],
  ['scrollbarSlider.hoverBackground', '--color-code-editor-scrollbar-hover'],
  ['scrollbarSlider.activeBackground', '--color-code-editor-scrollbar-active'],
];

const TRANSPARENT = '#00000000';

// Monaco accepts hex only ("#rgb", "#rrggbb", "#rrggbbaa"); its token rules take it without the "#"
function toHex(value: string): string | null {
  const hex = value.trim();
  return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex) ? hex : null;
}

/**
 * Monaco theme built from the app's CSS variables. `readVariable` returns a variable's value
 * (e.g. from getComputedStyle); values that aren't hex colors are skipped and Monaco's dark default applies.
 */
export function buildMonacoTheme(readVariable: (name: string) => string): MonacoThemeData {
  const rules: MonacoThemeData['rules'] = [];
  for (const [token, variable, fontStyle] of TOKEN_VARIABLES) {
    const hex = toHex(readVariable(variable));
    if (hex) rules.push({ token, foreground: hex.slice(1), ...(fontStyle ? { fontStyle } : {}) });
  }

  const colors: Record<string, string> = {
    'editor.background': TRANSPARENT,
    'editorGutter.background': TRANSPARENT,
    'editorOverviewRuler.border': TRANSPARENT,
    'scrollbar.shadow': TRANSPARENT,
    focusBorder: TRANSPARENT,
  };
  for (const [key, variable] of COLOR_VARIABLES) {
    const hex = toHex(readVariable(variable));
    if (hex) colors[key] = hex;
  }

  return { base: 'vs-dark', inherit: true, rules, colors };
}
