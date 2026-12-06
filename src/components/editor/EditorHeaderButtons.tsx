'use client';

import React from 'react';
import { Check, Copy, Maximize2, Minimize2 } from 'lucide-react';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { EDITOR_HEADER_BUTTON } from './editor-styles';

interface CopyButtonProps {
  value: string;
  label: string;
}

// Copy button of an editor header; shows a check mark after copying
export function EditorCopyButton({ value, label }: CopyButtonProps) {
  const { copied, copy } = useCopyToClipboard();
  return (
    <button
      type="button"
      onClick={() => copy(value)}
      disabled={!value}
      aria-label={label}
      title={label}
      className={EDITOR_HEADER_BUTTON}
    >
      {copied ? <Check className="size-3.5 text-green-500" /> : <Copy className="size-3.5" />}
    </button>
  );
}

interface FullscreenButtonProps {
  /** true inside the fullscreen view, where the button exits it */
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function EditorFullscreenButton({ active = false, disabled = false, onClick }: FullscreenButtonProps) {
  const label = active ? 'Exit fullscreen' : 'Fullscreen';
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className={EDITOR_HEADER_BUTTON}>
      {active ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
    </button>
  );
}
