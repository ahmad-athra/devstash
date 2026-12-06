'use client';

import React, { useEffect, useState } from 'react';
import Editor, { type BeforeMount } from '@monaco-editor/react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { MONACO_THEME, buildMonacoTheme } from '@/lib/code-editor';
import { formatFileSize } from '@/lib/file-upload';
import { FILE_PREVIEW_MAX_BYTES, isPreviewableSize, type FilePreview } from '@/lib/file-preview';
import { getItemFileUrl } from '@/lib/item-api';
import { EDITOR_OPTIONS } from '@/components/editor/CodeEditor';
import MarkdownPreview from '@/components/editor/MarkdownPreview';
import CsvTable from './CsvTable';

type TextPreview = Exclude<FilePreview, { kind: 'pdf' }>;

interface FilePreviewContentProps {
  itemId: string;
  fileName: string;
  fileSize?: number | null;
  preview: TextPreview;
  /** Called with the loaded text, e.g. for the header's copy button */
  onLoaded?: (text: string) => void;
}

type LoadState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'loaded'; text: string };

const handleBeforeMount: BeforeMount = (monaco) => {
  const styles = getComputedStyle(document.documentElement);
  monaco.editor.defineTheme(MONACO_THEME, buildMonacoTheme((name) => styles.getPropertyValue(name)));
};

// Body of the fullscreen file preview: fetches the file as text through the download
// proxy and renders it by kind. Mounted only while the view is open.
export default function FilePreviewContent({ itemId, fileName, fileSize, preview, onLoaded }: FilePreviewContentProps) {
  const tooLarge = !isPreviewableSize(fileSize);
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    if (tooLarge) return;
    const controller = new AbortController();

    fetch(getItemFileUrl(itemId, { preview: true }), { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(res.status === 404 ? 'This file is no longer available.' : 'Could not load the file.');
        }
        const text = await res.text();
        setState({ status: 'loaded', text });
        onLoaded?.(text);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Could not load the file.' });
      });

    return () => controller.abort();
  }, [itemId, tooLarge, onLoaded]);

  if (tooLarge) {
    return (
      <PreviewMessage>
        This file is too large to preview here ({formatFileSize(fileSize ?? 0)}, limit{' '}
        {formatFileSize(FILE_PREVIEW_MAX_BYTES)}). Open it in a new tab or download it.
      </PreviewMessage>
    );
  }

  if (state.status === 'loading') {
    return (
      <div className="flex flex-1 items-center justify-center" role="status" aria-label="Loading preview">
        <Loader2 className="h-6 w-6 animate-spin text-(--type-color,var(--color-zinc-500))" aria-hidden="true" />
      </div>
    );
  }

  if (state.status === 'error') {
    return <PreviewMessage error>{state.message}</PreviewMessage>;
  }

  if (preview.kind === 'markdown') {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <MarkdownPreview value={state.text} className="mx-auto max-w-3xl px-5 py-6 sm:px-8 sm:py-10" />
      </div>
    );
  }

  if (preview.kind === 'table') {
    return <CsvTable text={state.text} fileName={fileName} />;
  }

  return (
    <div className="min-h-0 flex-1">
      <Editor
        height="100%"
        theme={MONACO_THEME}
        language={preview.language}
        value={state.text}
        beforeMount={handleBeforeMount}
        loading={
          <pre className="h-full w-full overflow-hidden px-4 py-3 font-mono text-xs text-zinc-300 whitespace-pre">
            {state.text}
          </pre>
        }
        options={{
          ...EDITOR_OPTIONS,
          ariaLabel: `${fileName} contents`,
          readOnly: true,
          domReadOnly: true,
          renderLineHighlight: 'none',
          contextmenu: false,
          fontSize: 13,
          lineHeight: 20,
        }}
      />
    </div>
  );
}

function PreviewMessage({ children, error = false }: { children: React.ReactNode; error?: boolean }) {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <p className={`flex max-w-md items-start gap-2 text-sm ${error ? 'text-red-300' : 'text-zinc-400'}`}>
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{children}</span>
      </p>
    </div>
  );
}
