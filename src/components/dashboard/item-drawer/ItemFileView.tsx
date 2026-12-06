'use client';

import React, { useRef, useState } from 'react';
import { Download, ImageIcon, ImageOff, Loader2 } from 'lucide-react';
import type { Item } from '@/types/dashboard';
import { formatFileSize, getFileExtension, isStorageKey } from '@/lib/file-upload';
import { getItemFileUrl } from '@/lib/item-api';
import { getFileIconName } from '@/lib/file-icons';
import { DynamicIcon } from '../DynamicIcon';
import { useFileDownload } from '@/hooks/use-file-download';
import { useEditorFullscreen } from '@/components/editor/EditorFullscreen';
import { EditorFullscreenButton } from '@/components/editor/EditorHeaderButtons';
import { EDITOR_HEADER } from '@/components/editor/editor-styles';
import ImageFullscreen from './ImageFullscreen';
import FilePreviewButton from '../file-preview/FilePreviewButton';

const FILE_ACTION_BUTTON =
  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[color-mix(in_srgb,var(--type-color)_40%,transparent)] bg-[color-mix(in_srgb,var(--type-color)_14%,transparent)] px-3 text-xs font-semibold text-zinc-100 hover:bg-[color-mix(in_srgb,var(--type-color)_24%,transparent)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--type-color)_45%,transparent)]';

interface ItemFileViewProps {
  item: Item;
}

// File / image item content in the drawer: image preview or file info, plus Download.
// Files come through the download proxy (GET /api/items/[id]/file).
export default function ItemFileView({ item }: ItemFileViewProps) {
  const isImage = item.itemType.name.toLowerCase() === 'image';
  // Items without an uploaded file (e.g. seeded demo data) don't request it at all
  const hasFile = isStorageKey(item.fileUrl);
  const [imageStatus, setImageStatus] = useState<'loading' | 'loaded' | 'error'>(hasFile ? 'loading' : 'error');
  const frameRef = useRef<HTMLDivElement>(null);
  const fullscreen = useEditorFullscreen(frameRef);
  const fileName = item.fileName || 'file';
  const extension = getFileExtension(fileName);
  const { download: handleDownload, isDownloading } = useFileDownload(item.id, fileName);

  return (
    <div ref={frameRef} className="overflow-hidden rounded-xl border border-[color-mix(in_srgb,var(--type-color)_25%,transparent)] bg-zinc-900/30">
      {isImage && (
        <div className={`${EDITOR_HEADER} pl-3 pr-1`}>
          <ImageIcon className="h-3.5 w-3.5 shrink-0 text-(--type-color)" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-zinc-400" title={fileName}>{fileName}</span>
          <EditorFullscreenButton disabled={imageStatus !== 'loaded'} onClick={fullscreen.enter} />
        </div>
      )}
      {isImage && (
        <div className="relative flex min-h-32 items-center justify-center border-b border-zinc-800/80 bg-zinc-950/70 p-3">
          {imageStatus === 'loading' && (
            <div className="absolute inset-3 animate-pulse rounded-lg bg-zinc-800/60" aria-hidden="true" />
          )}
          {imageStatus === 'error' ? (
            <p className="flex items-center gap-2 py-8 text-xs text-zinc-500">
              <ImageOff className="h-4 w-4" aria-hidden="true" />
              Preview unavailable
            </p>
          ) : (
            // Served by the app's own proxy with auth cookies; next/image would need a loader for it
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={getItemFileUrl(item.id, { thumbnail: true })}
              alt={item.title}
              onLoad={() => setImageStatus('loaded')}
              onError={() => setImageStatus('error')}
              className={`max-h-80 w-auto max-w-full rounded-md object-contain transition-opacity ${imageStatus === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
            />
          )}
        </div>
      )}

      <div className="flex items-center gap-2 p-3 min-w-0">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--type-color)_12%,transparent)] text-(--type-color)">
          {isImage ? <ImageIcon className="h-5 w-5" aria-hidden="true" /> : <DynamicIcon name={getFileIconName(fileName)} className="h-5 w-5" aria-hidden="true" />}
        </span>
        <div className="ml-1 min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-zinc-200" title={fileName}>{fileName}</p>
          <p className="flex items-center gap-1.5 text-xs text-zinc-500">
            {extension && <span className="font-mono uppercase">{extension}</span>}
            {extension && item.fileSize ? <span aria-hidden="true">·</span> : null}
            {item.fileSize ? <span className="font-mono">{formatFileSize(item.fileSize)}</span> : null}
          </p>
        </div>
        {!isImage && (
          <FilePreviewButton
            file={{ id: item.id, title: item.title, fileName: item.fileName, fileSize: item.fileSize, hasFile, color: item.itemType.color }}
            className={FILE_ACTION_BUTTON}
            showLabel
          />
        )}
        <button
          type="button"
          onClick={handleDownload}
          disabled={isDownloading || !hasFile}
          aria-label={`Download ${fileName}`}
          title={hasFile ? 'Download' : 'File not available'}
          className={FILE_ACTION_BUTTON}
        >
          {isDownloading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
          <span className="hidden min-[400px]:inline">Download</span>
        </button>
      </div>

      {isImage && (
        <ImageFullscreen
          open={fullscreen.open}
          onOpenChange={fullscreen.setOpen}
          accentColor={fullscreen.accentColor}
          itemId={item.id}
          title={item.title}
          fileName={fileName}
        />
      )}
    </div>
  );
}
