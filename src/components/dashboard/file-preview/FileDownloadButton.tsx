'use client';

import React from 'react';
import { Download, Loader2 } from 'lucide-react';
import { useFileDownload } from '@/hooks/use-file-download';

interface FileDownloadButtonProps {
  itemId: string;
  fileName: string;
  hasFile: boolean;
  className: string;
  iconClassName?: string;
}

// Icon-only Download for file rows and cards. Doesn't open the drawer (stops the click).
export default function FileDownloadButton({
  itemId,
  fileName,
  hasFile,
  className,
  iconClassName = 'h-4 w-4',
}: FileDownloadButtonProps) {
  const { download, isDownloading } = useFileDownload(itemId, fileName);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void download();
      }}
      disabled={isDownloading || !hasFile}
      aria-label={`Download ${fileName}`}
      title={hasFile ? 'Download' : 'File not available'}
      className={className}
    >
      {isDownloading ? (
        <Loader2 className={`${iconClassName} animate-spin`} aria-hidden="true" />
      ) : (
        <Download className={iconClassName} aria-hidden="true" />
      )}
    </button>
  );
}
