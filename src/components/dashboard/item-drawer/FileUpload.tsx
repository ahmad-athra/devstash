'use client';

import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, ImageIcon, Loader2, UploadCloud, X } from 'lucide-react';
import type { FilePickerState } from '@/hooks/use-file-picker';
import {
  formatFileSize,
  getAcceptAttribute,
  getAllowedExtensions,
  UPLOAD_RULES,
  type UploadKind,
} from '@/lib/file-upload';

interface FileUploadProps {
  id: string;
  kind: UploadKind;
  state: FilePickerState;
  onSelect: (file: File) => void;
  onRemove: () => void;
  /** Upload progress (0-100) while the item is being created; null otherwise */
  progress: number | null;
  /** Server-side error for the file field */
  error?: string;
}

// Drop zone + chosen file card for file / image items. The file is only checked and
// previewed here; it is uploaded when the item is created (see useFilePicker).
export default function FileUpload({ id, kind, state, onSelect, onRemove, progress, error }: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const isUploading = progress !== null;
  const rule = UPLOAD_RULES[kind];
  const hint = `${getAllowedExtensions(kind).join(', ').toUpperCase()} · up to ${formatFileSize(rule.maxSize)}`;

  const pick = (files: FileList | null) => {
    const file = files?.[0];
    if (file && !isUploading) onSelect(file);
  };

  const dragProps = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      if (isUploading) return;
      e.dataTransfer.dropEffect = 'copy';
      setIsDragging(true);
    },
    onDragLeave: (e: React.DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDragging(false);
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      pick(e.dataTransfer.files);
    },
  };

  const input = (
    <input
      ref={inputRef}
      id={id}
      type="file"
      accept={getAcceptAttribute(kind)}
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(e) => {
        pick(e.target.files);
        // The same file can be picked again after removing it
        e.target.value = '';
      }}
    />
  );

  if (state.status === 'empty') {
    return (
      <div className="space-y-1.5">
        <button
          type="button"
          {...dragProps}
          onClick={() => inputRef.current?.click()}
          aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-[color-mix(in_srgb,var(--type-color)_25%,transparent)] ${
            isDragging
              ? 'border-(--type-color) bg-[color-mix(in_srgb,var(--type-color)_12%,transparent)]'
              : error
                ? 'border-red-500/50 bg-red-500/5'
                : 'border-[color-mix(in_srgb,var(--type-color)_30%,transparent)] bg-[color-mix(in_srgb,var(--type-color)_5%,transparent)] hover:border-[color-mix(in_srgb,var(--type-color)_55%,transparent)]'
          }`}
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--type-color)_14%,transparent)] text-(--type-color)">
            <UploadCloud className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-sm text-zinc-200">
            {isDragging ? (
              `Drop the ${kind} here`
            ) : (
              <>
                Drag and drop {kind === 'image' ? 'an image' : 'a file'} or{' '}
                <span className="font-semibold text-(--type-color) underline underline-offset-2">browse</span>
              </>
            )}
          </span>
          <span id={`${id}-hint`} className="text-[11px] font-mono text-zinc-500">{hint}</span>
        </button>
        {input}
        {error && <p id={`${id}-error`} className="text-xs text-red-400">{error}</p>}
      </div>
    );
  }

  const { file } = state;
  const previewUrl = state.status === 'ready' ? state.previewUrl : null;
  const message = state.status === 'invalid' ? state.error : error;
  const hasProblem = Boolean(message);

  return (
    <div className="space-y-1.5">
      <div
        {...dragProps}
        className={`overflow-hidden rounded-xl border bg-zinc-900/40 transition-colors ${
          isDragging
            ? 'border-(--type-color)'
            : hasProblem
              ? 'border-red-500/50'
              : 'border-[color-mix(in_srgb,var(--type-color)_28%,transparent)]'
        }`}
      >
        {previewUrl && (
          <div className="flex max-h-56 items-center justify-center border-b border-zinc-800/80 bg-zinc-950/70 p-2">
            {/* Local object URL preview; next/image doesn't apply to blob: URLs */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt={`Preview of ${file.name}`} className="max-h-52 w-auto max-w-full rounded-md object-contain" />
          </div>
        )}

        <div className="flex items-center gap-3 p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--type-color)_12%,transparent)] text-(--type-color)">
            {kind === 'image' ? <ImageIcon className="h-4.5 w-4.5" aria-hidden="true" /> : <FileText className="h-4.5 w-4.5" aria-hidden="true" />}
          </span>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-zinc-200" title={file.name}>{file.name}</p>
            <p className="flex items-center gap-1.5 text-[11px] text-zinc-500" aria-live="polite">
              <span className="font-mono">{formatFileSize(file.size)}</span>
              <span aria-hidden="true">·</span>
              {isUploading ? (
                <span className="flex items-center gap-1 text-zinc-400">
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  {progress < 100 ? `Uploading ${progress}%` : 'Saving…'}
                </span>
              ) : hasProblem ? (
                <span className="flex items-center gap-1 text-red-400">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  Can&apos;t be saved
                </span>
              ) : (
                <span className="flex items-center gap-1 text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Ready to upload
                </span>
              )}
            </p>
          </div>

          {hasProblem && !isUploading && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-(--type-color) hover:bg-[color-mix(in_srgb,var(--type-color)_12%,transparent)] transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-600"
            >
              Choose another
            </button>
          )}
          <button
            type="button"
            onClick={onRemove}
            disabled={isUploading}
            aria-label="Remove file"
            title="Remove file"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {isUploading && (
          <div
            role="progressbar"
            aria-label="Upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-1 w-full bg-zinc-800"
            style={{ '--upload-progress': `${progress}%` } as React.CSSProperties}
          >
            <div className="h-full w-(--upload-progress) bg-(--type-color) transition-[width] duration-200" />
          </div>
        )}
      </div>
      {input}
      {message && <p className="text-xs text-red-400">{message}</p>}
    </div>
  );
}
