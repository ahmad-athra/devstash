'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { validateUploadFile, type UploadKind } from '@/lib/file-upload';

export type FilePickerState =
  | { status: 'empty' }
  | { status: 'ready'; file: File; previewUrl: string | null }
  | { status: 'invalid'; file: File; error: string };

const EMPTY: FilePickerState = { status: 'empty' };

// The file chosen for a new file / image item. It stays in the browser (checked and,
// for images, previewed from a local object URL) until the item is created, so
// nothing reaches storage for an item that is never saved.
export function useFilePicker(kind: UploadKind) {
  const [state, setState] = useState<FilePickerState>(EMPTY);
  const previewRef = useRef<string | null>(null);

  const setPreview = useCallback((url: string | null) => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = url;
  }, []);

  const select = useCallback(
    (file: File) => {
      const problem = validateUploadFile(file, kind);
      if (problem) {
        setPreview(null);
        setState({ status: 'invalid', file, error: problem });
        return;
      }
      const previewUrl = kind === 'image' ? URL.createObjectURL(file) : null;
      setPreview(previewUrl);
      setState({ status: 'ready', file, previewUrl });
    },
    [kind, setPreview],
  );

  const reset = useCallback(() => {
    setPreview(null);
    setState(EMPTY);
  }, [setPreview]);

  // Free the preview when the form goes away
  useEffect(() => () => setPreview(null), [setPreview]);

  return {
    state,
    select,
    reset,
    file: state.status === 'ready' ? state.file : null,
  };
}
