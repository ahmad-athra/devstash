'use client';

import React from 'react';
import type { ItemSummary } from '@/types/dashboard';
import { formatShortDate } from '@/lib/date';
import { getFileIconName } from '@/lib/file-icons';
import { formatFileSize } from '@/lib/file-upload';
import { DynamicIcon } from './DynamicIcon';
import FileDownloadButton from './file-preview/FileDownloadButton';
import FilePreviewButton from './file-preview/FilePreviewButton';

interface FileRowProps {
  item: ItemSummary;
  onSelect: (item: ItemSummary) => void;
}

// Shared by the rows and the list header so the columns line up
export const FILE_ROW_COLUMNS = 'sm:grid sm:grid-cols-[minmax(0,1fr)_5.5rem_7.5rem_4.75rem] sm:items-center sm:gap-4';

const ROW_ACTION =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-[color-mix(in_srgb,var(--card-color)_18%,transparent)] hover:text-zinc-100 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--card-color)_45%,transparent)]';

// One file in the file list (like Google Drive): icon by extension, file name, size,
// upload date, Preview and Download. Clicking the row opens the drawer; the actions don't.
export default function FileRow({ item, onSelect }: FileRowProps) {
  const fileName = item.fileName || item.title;
  const hasFile = Boolean(item.hasFile);
  const size = item.fileSize ? formatFileSize(item.fileSize) : '—';
  const uploaded = formatShortDate(item.createdAt);
  const rowStyle = { '--card-color': item.itemType.color } as React.CSSProperties;

  return (
    <li
      onClick={() => onSelect(item)}
      data-item-card
      style={rowStyle}
      className={`group flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors hover:bg-[color-mix(in_srgb,var(--card-color)_8%,transparent)] ${FILE_ROW_COLUMNS}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--card-color)_12%,transparent)] text-(--card-color)">
          <DynamicIcon name={getFileIconName(item.fileName)} className="h-4.5 w-4.5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p
            className="truncate text-sm font-medium text-zinc-200 transition-colors group-hover:text-white"
            title={fileName}
          >
            {fileName}
          </p>
          {/* Mobile: size and date stack under the name */}
          <p className="truncate font-mono text-[11px] text-zinc-500 sm:hidden">
            {size} · <span title={`Uploaded ${uploaded}`}>{uploaded}</span>
          </p>
        </div>
      </div>

      <span className="hidden font-mono text-xs text-zinc-500 sm:block">{size}</span>
      <span className="hidden text-xs text-zinc-500 sm:block" title={`Uploaded ${uploaded}`}>
        {uploaded}
      </span>

      <div className="flex shrink-0 items-center justify-end gap-0.5">
        <FilePreviewButton
          file={{ id: item.id, title: item.title, fileName: item.fileName, fileSize: item.fileSize, hasFile, color: item.itemType.color }}
          className={ROW_ACTION}
        />
        <FileDownloadButton itemId={item.id} fileName={fileName} hasFile={hasFile} className={ROW_ACTION} />
      </div>
    </li>
  );
}
