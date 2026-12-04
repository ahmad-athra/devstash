'use client';

import React, { useRef, useState } from 'react';
import { useMediaQuery } from '@/hooks/use-media-query';
import {
  SPLIT_DEFAULT,
  SPLIT_MAX,
  SPLIT_MIN,
  nextSplitRatio,
  splitRatioFromPointer,
  type MarkdownEditorTab,
} from '@/lib/markdown-editor';
import EditorFullscreen from './EditorFullscreen';
import { EditorCopyButton } from './EditorHeaderButtons';
import MarkdownPreview from './MarkdownPreview';
import MarkdownTabs from './MarkdownTabs';

interface MarkdownFullscreenProps {
  open: boolean;
  accentColor?: string;
  onOpenChange: (open: boolean) => void;
  value: string;
  onChange?: (value: string) => void;
  readOnly: boolean;
  ariaLabel: string;
  title?: string | null;
  placeholder?: string;
}

const WRITE_AREA =
  'h-full w-full resize-none bg-transparent px-5 py-4 font-mono text-[13px] leading-relaxed text-zinc-200 placeholder-zinc-600 focus:outline-hidden';
const PANE_SCROLL = 'h-full overflow-y-auto';
const PREVIEW_PADDING = 'mx-auto max-w-3xl px-5 py-4 sm:px-8 sm:py-6';

// Fullscreen Markdown editor: write on the left, live preview on the right, with a draggable divider.
// Small screens get Write / Preview tabs instead; read-only shows the preview alone.
export default function MarkdownFullscreen({
  open,
  accentColor,
  onOpenChange,
  value,
  onChange,
  readOnly,
  ariaLabel,
  title,
  placeholder,
}: MarkdownFullscreenProps) {
  const isWide = useMediaQuery('(min-width: 768px)');
  const [ratio, setRatio] = useState(SPLIT_DEFAULT);
  const [dragging, setDragging] = useState(false);
  const [mobileTab, setMobileTab] = useState<MarkdownEditorTab>('write');
  const splitRef = useRef<HTMLDivElement>(null);

  const moveTo = (clientX: number) => {
    const rect = splitRef.current?.getBoundingClientRect();
    if (rect) setRatio(splitRatioFromPointer(clientX, rect.left, rect.width));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) moveTo(e.clientX);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const next = nextSplitRatio(ratio, e.key);
    if (next === null) return;
    e.preventDefault();
    setRatio(next);
  };

  const writeArea = (
    <textarea
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
      aria-label={ariaLabel}
      placeholder={placeholder}
      spellCheck={false}
      autoFocus
      className={WRITE_AREA}
    />
  );

  const preview = (
    <div className={PANE_SCROLL}>
      <MarkdownPreview value={value} className={PREVIEW_PADDING} />
    </div>
  );

  let body: React.ReactNode;
  if (readOnly) {
    body = preview;
  } else if (isWide) {
    body = (
      <div
        ref={splitRef}
        className={`grid h-full grid-cols-[minmax(0,var(--split))_auto_minmax(0,1fr)] ${dragging ? 'cursor-col-resize select-none' : ''}`}
        style={{ '--split': `${ratio * 100}%` } as React.CSSProperties}
      >
        <div className="min-h-0 min-w-0">{writeArea}</div>
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize editor and preview"
          aria-valuemin={Math.round(SPLIT_MIN * 100)}
          aria-valuemax={Math.round(SPLIT_MAX * 100)}
          aria-valuenow={Math.round(ratio * 100)}
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onDoubleClick={() => setRatio(SPLIT_DEFAULT)}
          onKeyDown={handleKeyDown}
          title="Drag to resize, double-click to reset"
          className="group relative flex w-3 cursor-col-resize touch-none justify-center outline-none"
        >
          <span
            className={`h-full w-px transition-colors group-hover:bg-(--type-color,var(--color-zinc-500)) group-focus-visible:bg-(--type-color,var(--color-zinc-400)) ${
              dragging ? 'bg-(--type-color,var(--color-zinc-500))' : 'bg-zinc-800'
            }`}
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 h-8 w-1 -translate-y-1/2 rounded-full bg-zinc-700 transition-colors group-hover:bg-zinc-400 group-focus-visible:bg-zinc-300"
          />
        </div>
        <div className="min-h-0 min-w-0 bg-zinc-900/30">{preview}</div>
      </div>
    );
  } else {
    body = mobileTab === 'write' ? writeArea : preview;
  }

  return (
    <EditorFullscreen
      open={open}
      accentColor={accentColor}
      onOpenChange={onOpenChange}
      title={title || ariaLabel}
      description={readOnly ? 'Markdown preview in fullscreen.' : 'Markdown editor in fullscreen with a live preview.'}
      leading={
        !readOnly && !isWide ? (
          <MarkdownTabs
            tabs={['write', 'preview']}
            active={mobileTab}
            onChange={setMobileTab}
            ariaLabel={`${ariaLabel} fullscreen view`}
          />
        ) : null
      }
      actions={<EditorCopyButton value={value} label="Copy content" />}
    >
      {body}
    </EditorFullscreen>
  );
}
