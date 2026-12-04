'use client';

import React, { useEffect, useRef, useState } from 'react';
import Editor, { type BeforeMount, type OnMount } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { toast } from 'sonner';
import { Check, Copy, ImageDown } from 'lucide-react';
import { getLanguageLabel } from '@/lib/languages';
import {
  EDITOR_MIN_EDIT_HEIGHT,
  EDITOR_MIN_HEIGHT,
  MONACO_THEME,
  buildMonacoTheme,
  clampEditorHeight,
  estimateEditorHeight,
  toMonacoLanguage,
} from '@/lib/code-editor';
import LanguageIcon from './LanguageIcon';
import CodeImageDialog from './CodeImageDialog';

interface CodeEditorProps {
  value: string;
  /** Stored item language (languages.ts value); shown in the header and used for highlighting */
  language?: string | null;
  /** Display mode: no editing, no cursor */
  readOnly?: boolean;
  onChange?: (value: string) => void;
  /** Accessible name of the editor's text area */
  ariaLabel: string;
  invalid?: boolean;
  placeholder?: string;
  /** Snippet file name shown in the header (e.g. "useDebounce.ts") */
  fileName?: string | null;
  /** Makes the file name editable inline in the header (edit mode) */
  onFileNameChange?: (fileName: string) => void;
  fileNameInvalid?: boolean;
  fileNameDescribedBy?: string;
  /** Item title; names the exported image when there is no file name */
  title?: string | null;
}

const HEADER_BUTTON =
  'flex size-8 shrink-0 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer';

const LINE_HEIGHT = 19;
const PADDING_Y = 12;

const EDITOR_OPTIONS: editor.IStandaloneEditorConstructionOptions = {
  fontFamily: 'var(--font-mono), ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: 12,
  lineHeight: LINE_HEIGHT,
  padding: { top: PADDING_Y, bottom: PADDING_Y },
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  automaticLayout: true,
  fixedOverflowWidgets: true,
  folding: false,
  glyphMargin: false,
  lineNumbersMinChars: 3,
  lineDecorationsWidth: 10,
  overviewRulerLanes: 0,
  overviewRulerBorder: false,
  hideCursorInOverviewRuler: true,
  stickyScroll: { enabled: false },
  tabSize: 2,
  // Snippets are fragments: no red squiggles for missing imports, no popups while typing
  renderValidationDecorations: 'off',
  quickSuggestions: false,
  suggestOnTriggerCharacters: false,
  parameterHints: { enabled: false },
  scrollbar: {
    verticalScrollbarSize: 8,
    horizontalScrollbarSize: 8,
    useShadows: false,
    // Let the drawer scroll once the editor reaches its top / bottom
    alwaysConsumeMouseWheel: false,
  },
};

// Monaco code editor with a macOS-style window header (dots, language, copy).
// Grows with its content up to EDITOR_MAX_HEIGHT, then scrolls.
export default function CodeEditor({
  value,
  language,
  readOnly = false,
  onChange,
  ariaLabel,
  invalid = false,
  placeholder,
  fileName,
  onFileNameChange,
  fileNameInvalid = false,
  fileNameDescribedBy,
  title,
}: CodeEditorProps) {
  const minHeight = readOnly ? EDITOR_MIN_HEIGHT : EDITOR_MIN_EDIT_HEIGHT;
  const [height, setHeight] = useState(() => estimateEditorHeight(value, LINE_HEIGHT, PADDING_Y * 2, minHeight));
  const [knownLanguages, setKnownLanguages] = useState<string[] | undefined>();
  const [copied, setCopied] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  const languageLabel = language && language !== 'plaintext' ? getLanguageLabel(language) : null;

  const handleBeforeMount: BeforeMount = (monaco) => {
    const styles = getComputedStyle(document.documentElement);
    monaco.editor.defineTheme(MONACO_THEME, buildMonacoTheme((name) => styles.getPropertyValue(name)));
    setKnownLanguages(monaco.languages.getLanguages().map((l: { id: string }) => l.id));
  };

  const handleMount: OnMount = (editorInstance) => {
    const fit = () => setHeight(clampEditorHeight(editorInstance.getContentHeight(), minHeight));
    fit();
    editorInstance.onDidContentSizeChange(fit);
  };

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success('Copied to clipboard');
      setCopied(true);
      if (resetTimer.current) clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  const fallback = (
    <pre className="h-full w-full overflow-hidden px-4 py-3 font-mono text-xs leading-[19px] text-zinc-300 whitespace-pre">
      {value}
    </pre>
  );

  return (
    <div
      role="group"
      aria-label={`${ariaLabel} code editor`}
      className={`overflow-hidden rounded-xl border bg-zinc-950/90 shadow-inner transition-colors ${
        invalid
          ? 'border-red-500/60'
          : 'border-zinc-800/80 focus-within:border-[color-mix(in_srgb,var(--type-color,var(--color-zinc-600))_60%,transparent)]'
      }`}
    >
      <div className="flex h-9 items-center gap-3 border-b border-zinc-800/80 bg-zinc-900/60 pl-3.5 pr-1">
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-(--color-window-close)" />
          <span className="size-2.5 rounded-full bg-(--color-window-minimize)" />
          <span className="size-2.5 rounded-full bg-(--color-window-maximize)" />
        </div>
        {onFileNameChange ? (
          <input
            type="text"
            value={fileName ?? ''}
            onChange={(e) => onFileNameChange(e.target.value)}
            aria-label="File name"
            aria-invalid={fileNameInvalid || undefined}
            aria-describedby={fileNameDescribedBy}
            placeholder="File name (optional)"
            spellCheck={false}
            autoComplete="off"
            className="h-7 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 font-mono text-xs text-zinc-200 placeholder-zinc-600 transition-colors hover:border-zinc-800 focus:border-zinc-700 focus:bg-zinc-950 focus:outline-hidden aria-invalid:border-red-500/60"
          />
        ) : (
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-zinc-300" title={fileName ?? undefined}>
            {fileName}
          </span>
        )}
        <div className="flex shrink-0 items-center gap-0.5">
          {languageLabel && (
            <span className="mr-1 flex min-w-0 items-center gap-1.5">
              <LanguageIcon language={language} className="size-3.5" />
              <span className="hidden truncate text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-400 min-[400px]:inline">
                {languageLabel}
              </span>
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            disabled={!value}
            aria-label="Export as image"
            title="Export as image"
            className={HEADER_BUTTON}
          >
            <ImageDown className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!value}
            aria-label="Copy code"
            title="Copy code"
            className={HEADER_BUTTON}
          >
            {copied ? <Check className="size-3.5 text-green-500" /> : <Copy className="size-3.5" />}
          </button>
        </div>
      </div>

      <Editor
        height={height}
        theme={MONACO_THEME}
        language={toMonacoLanguage(language, knownLanguages)}
        value={value}
        onChange={(next) => onChange?.(next ?? '')}
        beforeMount={handleBeforeMount}
        onMount={handleMount}
        loading={fallback}
        options={{
          ...EDITOR_OPTIONS,
          ariaLabel,
          readOnly,
          domReadOnly: readOnly,
          renderLineHighlight: readOnly ? 'none' : 'line',
          contextmenu: !readOnly,
          placeholder,
        }}
      />

      <CodeImageDialog
        open={isExportOpen}
        onOpenChange={setIsExportOpen}
        code={value}
        language={language}
        fileName={fileName}
        title={title}
      />
    </div>
  );
}
