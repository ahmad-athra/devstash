// Shared look for the CodeEditor and MarkdownEditor headers

/** Icon button in an editor header (copy, export, fullscreen) */
export const EDITOR_HEADER_BUTTON =
  'flex size-8 shrink-0 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer';

/** Editor frame; the border takes the item type color while focused */
export const EDITOR_FRAME = 'overflow-hidden rounded-xl border bg-zinc-950/90 shadow-inner transition-colors';
export const EDITOR_FRAME_BORDER =
  'border-zinc-800/80 focus-within:border-[color-mix(in_srgb,var(--type-color,var(--color-zinc-600))_60%,transparent)]';
export const EDITOR_FRAME_INVALID = 'border-red-500/60';

/** Header bar above the editor body */
export const EDITOR_HEADER = 'flex h-9 items-center gap-2 border-b border-zinc-800/80 bg-zinc-900/60';
