'use client';

import React, { useCallback, useState } from 'react';
import { Eye, ExternalLink } from 'lucide-react';
import { getFilePreview } from '@/lib/file-preview';
import { getItemFileUrl } from '@/lib/item-api';
import EditorFullscreen from '@/components/editor/EditorFullscreen';
import { EditorCopyButton } from '@/components/editor/EditorHeaderButtons';
import { EDITOR_HEADER_BUTTON } from '@/components/editor/editor-styles';
import FilePreviewContent from './FilePreviewContent';

export interface PreviewableFile {
  id: string;
  title: string;
  fileName?: string;
  fileSize?: number | null;
  /** The file is in storage (seeded placeholders aren't) */
  hasFile: boolean;
  /** Item type color, for the fullscreen accents */
  color: string;
}

interface FilePreviewButtonProps {
  file: PreviewableFile;
  className: string;
  /** Show "Preview" next to the icon from 400px up (drawer); icon only otherwise */
  showLabel?: boolean;
}

// Preview for a file item: a PDF opens in a new tab in the browser's own viewer (served
// inline but still sandboxed); text files (md, json, yaml, xml, csv, toml, ini, txt) open
// in the fullscreen view. Renders nothing for files that can't be previewed.
export default function FilePreviewButton({ file, className, showLabel = false }: FilePreviewButtonProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const fileName = file.fileName || file.title;
  const preview = getFilePreview(file.fileName);
  const handleLoaded = useCallback((value: string) => setText(value), []);

  if (!preview) return null;

  const label = `Preview ${fileName}`;
  const title = !file.hasFile ? 'File not available' : preview.kind === 'pdf' ? 'Open in new tab' : 'Preview';
  const content = (
    <>
      <Eye className="h-4 w-4" aria-hidden="true" />
      {showLabel && <span className="hidden min-[400px]:inline">Preview</span>}
    </>
  );

  // Rows and cards open the drawer on click; the preview must not
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  if (preview.kind === 'pdf') {
    return file.hasFile ? (
      <a
        href={getItemFileUrl(file.id, { preview: true })}
        target="_blank"
        rel="noopener noreferrer"
        onClick={stop}
        aria-label={`${label} in a new tab`}
        title={title}
        className={className}
      >
        {content}
      </a>
    ) : (
      <button type="button" disabled aria-label={label} title={title} className={className}>
        {content}
      </button>
    );
  }

  const rawUrl = getItemFileUrl(file.id, { preview: true });

  return (
    // The fullscreen view is portaled, but React still bubbles its events to this wrapper
    <span className="contents" onClick={stop}>
      <button
        type="button"
        onClick={() => {
          setText('');
          setOpen(true);
        }}
        disabled={!file.hasFile}
        aria-label={label}
        title={title}
        className={className}
      >
        {content}
      </button>
      <EditorFullscreen
        open={open}
        onOpenChange={setOpen}
        accentColor={file.color}
        title={fileName}
        description={`Preview of the file ${fileName}`}
        leading={<Eye className="ml-1.5 mr-0.5 size-3.5 shrink-0 text-(--type-color)" aria-hidden="true" />}
        actions={
          <>
            <a
              href={rawUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open as plain text in a new tab"
              title="Open as plain text in a new tab"
              className={EDITOR_HEADER_BUTTON}
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <EditorCopyButton value={text} label="Copy contents" />
          </>
        }
      >
        {open && (
          <FilePreviewContent
            itemId={file.id}
            fileName={fileName}
            fileSize={file.fileSize}
            preview={preview}
            onLoaded={handleLoaded}
          />
        )}
      </EditorFullscreen>
    </span>
  );
}
