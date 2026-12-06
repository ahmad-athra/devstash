'use client';

import React, { useCallback, useState } from 'react';
import { ImageOff, Loader2 } from 'lucide-react';
import EditorFullscreen from '@/components/editor/EditorFullscreen';
import { getItemFileUrl } from '@/lib/item-api';

interface ImageFullscreenProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemId: string;
  title: string;
  fileName: string;
  accentColor?: string;
}

type Source = 'original' | 'thumbnail' | 'none';

// Full-viewport view of an image item: the original file, fitted to the screen.
// Falls back to the thumbnail if the original can't be loaded. Escape or the
// exit button closes only this view, not the drawer.
export default function ImageFullscreen({ open, onOpenChange, itemId, title, fileName, accentColor }: ImageFullscreenProps) {
  return (
    <EditorFullscreen
      open={open}
      onOpenChange={onOpenChange}
      accentColor={accentColor}
      title={fileName}
      description={`Fullscreen view of the image ${title}`}
    >
      {/* Remounted on every open, so a failed load is retried */}
      {open && <FullscreenImage itemId={itemId} title={title} />}
    </EditorFullscreen>
  );
}

function FullscreenImage({ itemId, title }: { itemId: string; title: string }) {
  const [source, setSource] = useState<Source>('original');
  const [loaded, setLoaded] = useState(false);

  const handleError = () => {
    setLoaded(false);
    setSource((current) => (current === 'original' ? 'thumbnail' : 'none'));
  };

  // A cached image can finish loading before React attaches onLoad
  const checkLoaded = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);

  if (source === 'none') {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 text-sm text-zinc-500">
        <ImageOff className="h-5 w-5" aria-hidden="true" />
        Image unavailable
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 items-center justify-center p-4 sm:p-8">
      {!loaded && (
        <Loader2 className="absolute h-6 w-6 animate-spin text-(--type-color,var(--color-zinc-500))" aria-hidden="true" />
      )}
      {/* Served by the app's own auth-checked proxy; next/image would need a loader for it */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={source}
        ref={checkLoaded}
        src={getItemFileUrl(itemId, { thumbnail: source === 'thumbnail' })}
        alt={title}
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`max-h-full max-w-full rounded-md object-contain shadow-2xl transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
