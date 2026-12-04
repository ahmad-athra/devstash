'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EditorFullscreenButton } from './EditorHeaderButtons';
import { EDITOR_HEADER } from './editor-styles';

/** Fullscreen state of an editor, plus the item type color read from its frame (the portal doesn't inherit it) */
export function useEditorFullscreen(frameRef: React.RefObject<HTMLElement | null>) {
  const [open, setOpen] = useState(false);
  const [accentColor, setAccentColor] = useState<string | undefined>();

  const enter = () => {
    const color = frameRef.current ? getComputedStyle(frameRef.current).getPropertyValue('--type-color').trim() : '';
    setAccentColor(color || undefined);
    setOpen(true);
  };

  return { open, setOpen, enter, accentColor };
}

interface EditorFullscreenProps {
  open: boolean;
  /** Item type color for focus and accents */
  accentColor?: string;
  onOpenChange: (open: boolean) => void;
  /** Dialog title, e.g. the file name or "Content" */
  title: string;
  /** Read by screen readers when the view opens */
  description: string;
  /** Shown left of the title (window dots, tabs...) */
  leading?: React.ReactNode;
  /** Header actions, left of the exit button */
  actions?: React.ReactNode;
  children: React.ReactNode;
}

// Full-viewport editor view. Rendered in a portal, so it escapes the drawer / dialog it was opened from;
// Escape or the exit button closes only this view.
export default function EditorFullscreen({
  open,
  accentColor,
  onOpenChange,
  title,
  description,
  leading,
  actions,
  children,
}: EditorFullscreenProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        style={accentColor ? ({ '--type-color': accentColor } as React.CSSProperties) : undefined}
        className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-zinc-950 p-0 text-zinc-200 ring-0 sm:max-w-none data-open:zoom-in-100 data-closed:zoom-out-100"
      >
        <div className={`${EDITOR_HEADER} h-11 shrink-0 px-2 sm:px-3`}>
          {leading}
          <DialogTitle className="min-w-0 flex-1 truncate font-mono text-xs font-normal text-zinc-300">{title}</DialogTitle>
          <DialogDescription className="sr-only">{description}</DialogDescription>
          <div className="flex shrink-0 items-center gap-0.5">
            {actions}
            <EditorFullscreenButton active onClick={() => onOpenChange(false)} />
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
