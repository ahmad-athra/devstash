import type React from 'react';

// Shared look for the item drawer view, the edit form and the New Item dialog,
// so a type, tag or collection renders the same in all three.

export const SECTION_LABEL = 'text-[10px] font-bold text-zinc-500 uppercase tracking-widest';

// Neutral fallback when no type or collection color is known
export const NEUTRAL_COLOR = 'var(--color-tag-neutral)';

// Tinted chip driven by a --chip-color CSS variable
export const CHIP =
  'text-(--chip-color) bg-[color-mix(in_srgb,var(--chip-color)_10%,transparent)] border border-[color-mix(in_srgb,var(--chip-color)_28%,transparent)]';

export const chipStyle = (color: string) => ({ '--chip-color': color }) as React.CSSProperties;

export const typeColorStyle = (color?: string) => ({ '--type-color': color ?? NEUTRAL_COLOR }) as React.CSSProperties;

// Description block: type-colored left bar on a light type tint
export const DESCRIPTION_ACCENT =
  'rounded-r-xl rounded-l-sm border border-l-[3px] border-[color-mix(in_srgb,var(--type-color)_18%,transparent)] border-l-(--type-color) bg-[color-mix(in_srgb,var(--type-color)_7%,transparent)]';

// Code / content surface
export const CODE_SURFACE = 'rounded-xl border border-zinc-800/80 bg-zinc-950/90 shadow-inner';

// Icon tile in the type color (drawer header, New Item dialog header)
export const TYPE_ICON_TILE =
  'flex size-9 shrink-0 items-center justify-center rounded-lg text-(--type-color) bg-[color-mix(in_srgb,var(--type-color)_12%,transparent)]';
