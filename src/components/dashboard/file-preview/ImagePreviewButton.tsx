'use client';

import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import ImageFullscreen from '../item-drawer/ImageFullscreen';

interface ImagePreviewButtonProps {
  itemId: string;
  title: string;
  fileName: string;
  hasFile: boolean;
  /** Item type color, for the fullscreen accents */
  color: string;
  className: string;
  iconClassName?: string;
}

// Icon-only Preview for image cards: opens the image fullscreen without opening the drawer.
export default function ImagePreviewButton({
  itemId,
  title,
  fileName,
  hasFile,
  color,
  className,
  iconClassName = 'h-3.5 w-3.5',
}: ImagePreviewButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    // The fullscreen view is portaled, but React still bubbles its events to the card
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!hasFile}
        aria-label={`Preview ${fileName} fullscreen`}
        title={hasFile ? 'Preview' : 'File not available'}
        className={className}
      >
        <Eye className={iconClassName} aria-hidden="true" />
      </button>
      <ImageFullscreen
        open={open}
        onOpenChange={setOpen}
        accentColor={color}
        itemId={itemId}
        title={title}
        fileName={fileName}
      />
    </span>
  );
}
