'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { getTagColor } from '@/lib/tag-colors';
import { addTags, splitTagInput } from '@/lib/tags';
import { CHIP, chipStyle } from './item-styles';

interface TagsInputProps {
  id: string;
  value: string[];
  onChange: (tags: string[]) => void;
  invalid?: boolean;
  describedBy?: string;
  /** Client-side rule errors (too long, too many) */
  onError: (message: string | null) => void;
  placeholder?: string;
}

const DUPLICATE_FLASH_MS = 1200;

// Tags as colored chips inside one input box (modeled on the shadcn.io Tags Input).
// Enter or comma adds, Backspace highlights then removes the last chip, arrows move
// between chips, Escape clears the highlight, paste splits on commas, blur adds.
export default function TagsInput({ id, value, onChange, invalid, describedBy, onError, placeholder }: TagsInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [text, setText] = useState('');
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const [flashed, setFlashed] = useState<string | null>(null);

  useEffect(() => () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
  }, []);

  const flash = (tag: string) => {
    setFlashed(tag);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlashed(null), DUPLICATE_FLASH_MS);
  };

  // Adds the candidates; returns true when the typed text can be cleared
  const commit = (candidates: string[]) => {
    if (candidates.length === 0) return true;
    const result = addTags(value, candidates);
    if (result.duplicate) flash(result.duplicate);
    onError(result.error ?? null);
    if (result.tags.length !== value.length) onChange(result.tags);
    // Keep text that couldn't be added so the user can fix it
    return !result.error || result.tags.length !== value.length;
  };

  const commitText = () => {
    if (commit(splitTagInput(text))) setText('');
  };

  const removeAt = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
    onError(null);
    setHighlighted(null);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const atStart = e.currentTarget.selectionStart === 0 && e.currentTarget.selectionEnd === 0;

    switch (e.key) {
      case 'Enter':
        // Empty field: let Enter submit the form as usual
        if (text.trim()) {
          e.preventDefault();
          commitText();
        }
        return;
      case ',':
        e.preventDefault();
        commitText();
        return;
      case 'Backspace':
        if (!atStart || value.length === 0) break;
        e.preventDefault();
        if (highlighted !== null) removeAt(highlighted);
        else setHighlighted(value.length - 1);
        return;
      case 'Delete':
        if (highlighted === null) break;
        e.preventDefault();
        removeAt(highlighted);
        return;
      case 'ArrowLeft':
        if (!atStart || value.length === 0) break;
        e.preventDefault();
        setHighlighted((h) => (h === null ? value.length - 1 : Math.max(0, h - 1)));
        return;
      case 'ArrowRight':
        if (highlighted === null) break;
        e.preventDefault();
        setHighlighted((h) => (h !== null && h < value.length - 1 ? h + 1 : null));
        return;
      case 'Escape':
        // Only clear the highlight; with nothing highlighted Escape closes the overlay as usual
        if (highlighted === null) break;
        e.preventDefault();
        e.stopPropagation();
        setHighlighted(null);
        return;
    }
    setHighlighted(null);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!/[,\n]/.test(pasted)) return;
    e.preventDefault();
    if (commit(splitTagInput(`${text},${pasted.replace(/\n/g, ',')}`))) setText('');
  };

  const highlightedTag = highlighted !== null ? value[highlighted] : null;

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      data-invalid={invalid || undefined}
      className="flex min-h-10 w-full cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-2 py-1 transition-colors focus-within:border-[color-mix(in_srgb,var(--type-color)_60%,transparent)] focus-within:ring-3 focus-within:ring-[color-mix(in_srgb,var(--type-color)_18%,transparent)] data-invalid:border-red-500/60 data-invalid:focus-within:ring-red-500/20"
    >
      {value.length > 0 && (
        <ul aria-label="Tags" className="contents">
          {value.map((tag, index) => {
            const isActive = highlighted === index || flashed === tag;
            return (
              <li
                key={tag}
                style={chipStyle(getTagColor(tag))}
                data-active={isActive || undefined}
                className={`${CHIP} flex h-8 max-w-full items-center rounded-md pl-2.5 font-mono text-xs transition-shadow data-active:ring-2 data-active:ring-(--chip-color)`}
              >
                <span className="truncate">#{tag}</span>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={`Remove tag ${tag}`}
                  title={`Remove ${tag}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeAt(index);
                  }}
                  className="flex h-8 w-7 shrink-0 cursor-pointer items-center justify-center rounded-r-md opacity-70 hover:opacity-100"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setHighlighted(null);
        }}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onBlur={() => {
          commitText();
          setHighlighted(null);
        }}
        placeholder={value.length === 0 ? placeholder : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoCapitalize="off"
        autoComplete="off"
        spellCheck={false}
        className="h-8 min-w-24 flex-1 bg-transparent px-1.5 font-mono text-sm text-zinc-200 placeholder-zinc-600 outline-hidden"
      />
      {value.length > 0 && (
        <button
          type="button"
          aria-label="Clear all tags"
          title="Clear all tags"
          onClick={(e) => {
            e.stopPropagation();
            onChange([]);
            onError(null);
            setHighlighted(null);
            inputRef.current?.focus();
          }}
          className="ml-auto flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 focus-visible:outline-2 focus-visible:outline-(--type-color)"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
      <span className="sr-only" aria-live="polite">
        {highlightedTag ? `Tag ${highlightedTag} selected. Press Backspace to remove it.` : ''}
      </span>
    </div>
  );
}
