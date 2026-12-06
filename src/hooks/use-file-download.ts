'use client';

import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { getItemFileUrl } from '@/lib/item-api';

// Downloads a file / image item's original through the download proxy.
// Fetched first, so a missing file shows a toast instead of saving an error page.
export function useFileDownload(itemId: string, fileName: string) {
  const [isDownloading, setIsDownloading] = useState(false);

  const download = useCallback(async () => {
    setIsDownloading(true);
    try {
      const res = await fetch(getItemFileUrl(itemId, { download: true }));
      if (!res.ok) {
        toast.error(res.status === 404 ? 'This file is no longer available' : 'Could not download the file');
        return;
      }
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast.error('Could not download the file');
    } finally {
      setIsDownloading(false);
    }
  }, [itemId, fileName]);

  return { download, isDownloading };
}
