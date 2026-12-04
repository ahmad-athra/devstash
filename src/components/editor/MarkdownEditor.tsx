'use client';

import { useId, useRef, useState } from 'react';
import { getMarkdownEditorTabs, type MarkdownEditorTab } from '@/lib/markdown-editor';
import { useEditorFullscreen } from './EditorFullscreen';
import { EditorCopyButton, EditorFullscreenButton } from './EditorHeaderButtons';
import MarkdownFullscreen from './MarkdownFullscreen';
import MarkdownPreview from './MarkdownPreview';
import MarkdownTabs from './MarkdownTabs';
import { EDITOR_FRAME, EDITOR_FRAME_BORDER, EDITOR_FRAME_INVALID, EDITOR_HEADER } from './editor-styles';

interface MarkdownEditorProps {
  value: string;
  /** Display mode: only the Preview tab, no editing */
  readOnly?: boolean;
  onChange?: (value: string) => void;
  /** Accessible name of the editor */
  ariaLabel: string;
  /** Id of the write area, so a form label can point at it */
  id?: string;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
  /** Item title, shown in the fullscreen header */
  title?: string | null;
}

// Markdown editor for notes and prompts: Write / Preview tabs in a header styled like the CodeEditor,
// GitHub Flavored Markdown with Mermaid diagrams, and a fullscreen split view.
// Grows with its content up to 400px, then scrolls. Raw HTML in the content is never rendered.
export default function MarkdownEditor({
  value,
  readOnly = false,
  onChange,
  ariaLabel,
  id,
  invalid = false,
  describedBy,
  placeholder,
  title,
}: MarkdownEditorProps) {
  const tabs = getMarkdownEditorTabs(readOnly);
  const [activeTab, setActiveTab] = useState<MarkdownEditorTab>(tabs[0]);
  const tab = tabs.includes(activeTab) ? activeTab : tabs[0];
  const panelId = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  const fullscreen = useEditorFullscreen(frameRef);

  return (
    <div
      ref={frameRef}
      role="group"
      aria-label={`${ariaLabel} markdown editor`}
      className={`${EDITOR_FRAME} ${invalid ? EDITOR_FRAME_INVALID : EDITOR_FRAME_BORDER}`}
    >
      <div className={`${EDITOR_HEADER} pl-1.5 pr-1`}>
        <MarkdownTabs
          tabs={tabs}
          active={tab}
          onChange={setActiveTab}
          ariaLabel={`${ariaLabel} view`}
          panelId={panelId}
        />
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <EditorFullscreenButton onClick={fullscreen.enter} />
          <EditorCopyButton value={value} label="Copy content" />
        </div>
      </div>

      <div id={panelId} role="tabpanel" aria-label={tab === 'write' ? 'Write' : 'Preview'}>
        {tab === 'write' ? (
          <textarea
            id={id}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            aria-label={ariaLabel}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            placeholder={placeholder}
            spellCheck={false}
            className="block min-h-40 max-h-100 w-full resize-none overflow-y-auto bg-transparent px-4 py-3 font-mono text-xs leading-relaxed text-zinc-200 placeholder-zinc-600 field-sizing-content focus:outline-hidden"
          />
        ) : (
          <div className="max-h-100 overflow-y-auto">
            <MarkdownPreview value={value} className="px-4 py-3" />
          </div>
        )}
      </div>

      <MarkdownFullscreen
        open={fullscreen.open}
        accentColor={fullscreen.accentColor}
        onOpenChange={fullscreen.setOpen}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        ariaLabel={ariaLabel}
        title={title}
        placeholder={placeholder}
      />
    </div>
  );
}
