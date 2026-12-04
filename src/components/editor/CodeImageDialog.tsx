'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { toBlob, toPng, toSvg } from 'html-to-image';
import { toast } from 'sonner';
import { Copy, Download, ImageDown, Loader2 } from 'lucide-react';
import { highlightCode } from '@/lib/syntaxHighlighter';
import { getAppFontEmbedCSS, parseFontFamilies } from '@/lib/font-embed';
import {
  CODE_IMAGE_BACKGROUNDS,
  CODE_IMAGE_FORMATS,
  CODE_IMAGE_PADDINGS,
  CODE_IMAGE_SCALES,
  CODE_IMAGE_STORAGE_KEY,
  CODE_IMAGE_THEMES,
  countCodeLines,
  getCodeImageFileName,
  parseCodeImageOptions,
  type CodeImageBackground,
  type CodeImageOptions,
  type CodeImagePadding,
} from '@/lib/code-image';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SECTION_LABEL } from '@/components/dashboard/item-drawer/item-styles';
import LanguageIcon from './LanguageIcon';

interface CodeImageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  code: string;
  language?: string | null;
  fileName?: string | null;
  /** Item title; names the downloaded file when there is no file name */
  title?: string | null;
}

// Static class names so Tailwind generates them (values live in globals.css)
const BACKGROUND_CLASS: Record<CodeImageBackground, string> = {
  aurora: 'bg-(image:--code-image-bg-aurora)',
  sunset: 'bg-(image:--code-image-bg-sunset)',
  ocean: 'bg-(image:--code-image-bg-ocean)',
  forest: 'bg-(image:--code-image-bg-forest)',
  candy: 'bg-(image:--code-image-bg-candy)',
  midnight: 'bg-(image:--code-image-bg-midnight)',
  graphite: 'bg-(image:--code-image-bg-graphite)',
  transparent: 'bg-transparent',
};

const PADDING_CLASS: Record<CodeImagePadding, string> = {
  16: 'p-4',
  32: 'p-8',
  64: 'p-16',
  96: 'p-24',
};

const CHECKERBOARD =
  '[background:repeating-conic-gradient(var(--color-zinc-800)_0_25%,var(--color-zinc-900)_0_50%)_0_0/16px_16px]';

// The preview is scaled down to fit this box, so the dialog never scrolls sideways
const PREVIEW_MAX_HEIGHT = 340;

function readSavedOptions(): CodeImageOptions {
  if (typeof window === 'undefined') return parseCodeImageOptions(null);
  try {
    return parseCodeImageOptions(window.localStorage.getItem(CODE_IMAGE_STORAGE_KEY));
  } catch {
    return parseCodeImageOptions(null);
  }
}

function downloadDataUrl(dataUrl: string, name: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = name;
  link.click();
}

interface SegmentedProps<T extends string | number> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Segmented<T extends string | number>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div className="space-y-1.5">
      <span className={SECTION_LABEL}>{label}</span>
      <div role="group" aria-label={label} className="flex rounded-lg border border-zinc-800 bg-zinc-900/60 p-0.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className="h-8 flex-1 rounded-md px-2 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100 aria-pressed:bg-zinc-800 aria-pressed:text-zinc-100 cursor-pointer"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ToggleProps {
  label: string;
  checked: boolean;
  disabled?: boolean;
  hint?: string;
  onChange: (checked: boolean) => void;
}

function Toggle({ label, checked, disabled = false, hint, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      title={hint}
      onClick={() => onChange(!checked)}
      className="group flex min-h-8 items-center justify-between gap-3 text-left text-xs text-zinc-300 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
    >
      <span>{label}</span>
      <span className="relative h-4.5 w-8 shrink-0 rounded-full bg-zinc-700 transition-colors group-aria-checked:bg-blue-600">
        <span className="absolute left-0.5 top-0.5 size-3.5 rounded-full bg-white transition-transform group-aria-checked:translate-x-3.5" />
      </span>
    </button>
  );
}

// Turns code into a shareable image (like carbon.now.sh): styled window on a background, PNG / SVG
export default function CodeImageDialog({ open, onOpenChange, code, language, fileName, title }: CodeImageDialogProps) {
  const [options, setOptions] = useState<CodeImageOptions>(readSavedOptions);
  const [previewBox, setPreviewBox] = useState<HTMLDivElement | null>(null);
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [fit, setFit] = useState({ scale: 1, width: 0, height: 0 });
  const [busy, setBusy] = useState<'download' | 'copy' | null>(null);

  const html = useMemo(() => highlightCode(code, language || 'plaintext'), [code, language]);
  const lineCount = countCodeLines(code);
  const hasFileName = Boolean(fileName?.trim());
  const showTitle = options.showFileName && hasFileName;
  const showHeader = options.showWindowControls || showTitle;

  const update = (patch: Partial<CodeImageOptions>) => {
    setOptions((current) => {
      const next = { ...current, ...patch };
      try {
        window.localStorage.setItem(CODE_IMAGE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Private mode / storage full: the options just aren't remembered
      }
      return next;
    });
  };

  // Scale the real-size frame down to fit the preview box
  useEffect(() => {
    if (!previewBox || !frame) return;
    const measure = () => {
      const width = frame.offsetWidth;
      const height = frame.offsetHeight;
      if (!width || !height) return;
      const scale = Math.min(1, previewBox.clientWidth / width, PREVIEW_MAX_HEIGHT / height);
      setFit({ scale, width: width * scale, height: height * scale });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(previewBox);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [previewBox, frame]);

  // Only the fonts the image uses are inlined, from the app's own stylesheets (see font-embed.ts)
  const getCaptureOptions = async () => {
    const elements: Element[] = [];
    if (frame) elements.push(frame, ...Array.from(frame.querySelectorAll('code')));
    const families = elements.flatMap((el) => parseFontFamilies(getComputedStyle(el).fontFamily));
    // Standard properties only: copying the hundreds of inherited CSS variables onto every element
    // would make an SVG of a few lines several megabytes
    const includeStyleProperties = frame
      ? Array.from(getComputedStyle(frame)).filter((property) => !property.startsWith('--'))
      : undefined;
    return {
      pixelRatio: options.scale,
      cacheBust: true,
      includeStyleProperties,
      fontEmbedCSS: await getAppFontEmbedCSS(families),
    };
  };
  const downloadName = getCodeImageFileName(fileName, title, options.format);

  const handleDownload = async () => {
    if (!frame || busy) return;
    setBusy('download');
    try {
      const captureOptions = await getCaptureOptions();
      const dataUrl = options.format === 'svg' ? await toSvg(frame, captureOptions) : await toPng(frame, captureOptions);
      downloadDataUrl(dataUrl, downloadName);
      toast.success(`Saved ${downloadName}`);
    } catch {
      toast.error('Could not create the image. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const handleCopy = async () => {
    if (!frame || busy) return;
    setBusy('copy');
    try {
      // Pass the blob as a promise so the clipboard write keeps the click's user activation (Safari)
      const blob = getCaptureOptions()
        .then((captureOptions) => toBlob(frame, captureOptions))
        .then((result) => {
          if (!result) throw new Error('Empty image');
          return result;
        });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      toast.success('Image copied to clipboard');
    } catch {
      toast.error('Could not copy the image. Try downloading it instead.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 p-0 bg-zinc-950 text-zinc-200 ring-zinc-800 sm:max-w-3xl">
        <DialogHeader className="flex-row items-center gap-3 border-b border-zinc-800/80 px-4 pt-4 pb-3 pr-12 sm:px-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-zinc-300" aria-hidden="true">
            <ImageDown className="size-4.5" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <DialogTitle className="text-zinc-100">Code image</DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">Export this code as a PNG or SVG to share.</DialogDescription>
          </div>
        </DialogHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
          <div
            ref={setPreviewBox}
            role="img"
            aria-label="Image preview"
            className={`flex justify-center overflow-hidden rounded-xl border border-zinc-800 p-0 ${CHECKERBOARD}`}
          >
            <div className="relative overflow-hidden h-(--fit-h) w-(--fit-w)" style={{ '--fit-w': `${fit.width}px`, '--fit-h': `${fit.height}px` } as React.CSSProperties}>
              <div className="absolute left-0 top-0 w-max origin-top-left scale-(--fit-scale)" style={{ '--fit-scale': fit.scale } as React.CSSProperties}>
                {/* Captured as the image, at its real size */}
                <div ref={setFrame} className={`inline-block ${BACKGROUND_CLASS[options.background]} ${PADDING_CLASS[options.padding]}`}>
                  <div
                    className={`code-image-theme-${options.theme} min-w-105 max-w-[1200px] overflow-hidden rounded-xl border border-(--code-window-border) bg-(--code-window-bg) shadow-[0_20px_60px_rgb(0_0_0/0.45)]`}
                  >
                    {showHeader && (
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 pt-3.5">
                        <div className="flex items-center gap-2">
                          {options.showWindowControls && (
                            <>
                              <span className="size-3 rounded-full bg-(--color-window-close)" />
                              <span className="size-3 rounded-full bg-(--color-window-minimize)" />
                              <span className="size-3 rounded-full bg-(--color-window-maximize)" />
                            </>
                          )}
                        </div>
                        <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-(--code-window-title)">
                          {showTitle && (
                            <>
                              <LanguageIcon language={language} className="size-3.5" />
                              <span className="truncate font-mono">{fileName}</span>
                            </>
                          )}
                        </div>
                        <div />
                      </div>
                    )}
                    <div className="flex px-4 pt-3 pb-4 font-mono text-[13px] leading-[1.65]">
                      {options.showLineNumbers && (
                        <div className="select-none pr-4 text-right text-(--code-window-gutter)">
                          {Array.from({ length: lineCount }, (_, i) => (
                            <div key={i}>{i + 1}</div>
                          ))}
                        </div>
                      )}
                      <pre className="m-0 whitespace-pre font-mono">
                        <code dangerouslySetInnerHTML={{ __html: html }} />
                      </pre>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className={SECTION_LABEL}>Background</span>
            <div role="group" aria-label="Background" className="flex flex-wrap gap-2">
              {CODE_IMAGE_BACKGROUNDS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  aria-label={bg.label}
                  title={bg.label}
                  aria-pressed={options.background === bg.id}
                  onClick={() => update({ background: bg.id })}
                  className={`size-8 rounded-full border border-white/15 ring-offset-2 ring-offset-zinc-950 transition-shadow aria-pressed:ring-2 aria-pressed:ring-zinc-200 cursor-pointer ${
                    bg.id === 'transparent' ? CHECKERBOARD : BACKGROUND_CLASS[bg.id]
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Segmented
              label="Theme"
              value={options.theme}
              options={CODE_IMAGE_THEMES.map((t) => ({ value: t.id, label: t.label }))}
              onChange={(theme) => update({ theme })}
            />
            <Segmented
              label="Padding"
              value={options.padding}
              options={CODE_IMAGE_PADDINGS.map((p) => ({ value: p, label: String(p) }))}
              onChange={(padding) => update({ padding })}
            />
            <Segmented
              label="Size"
              value={options.scale}
              options={CODE_IMAGE_SCALES.map((s) => ({ value: s, label: `${s}x` }))}
              onChange={(scale) => update({ scale })}
            />
            <Segmented
              label="Format"
              value={options.format}
              options={CODE_IMAGE_FORMATS.map((f) => ({ value: f, label: f.toUpperCase() }))}
              onChange={(format) => update({ format })}
            />
          </div>

          <div className="grid gap-x-6 gap-y-1 sm:grid-cols-3">
            <Toggle
              label="Window controls"
              checked={options.showWindowControls}
              onChange={(showWindowControls) => update({ showWindowControls })}
            />
            <Toggle
              label="File name"
              checked={options.showFileName && hasFileName}
              disabled={!hasFileName}
              hint={hasFileName ? undefined : 'Give the snippet a file name to show it here'}
              onChange={(showFileName) => update({ showFileName })}
            />
            <Toggle
              label="Line numbers"
              checked={options.showLineNumbers}
              onChange={(showLineNumbers) => update({ showLineNumbers })}
            />
          </div>
        </div>

        <DialogFooter className="m-0 flex-row items-center justify-end gap-2 rounded-b-xl border-t border-zinc-800/80 bg-zinc-950 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={handleCopy}
            disabled={busy !== null}
            className="flex h-9 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 text-xs font-semibold text-zinc-200 transition-colors hover:bg-zinc-800 disabled:opacity-60 cursor-pointer"
          >
            {busy === 'copy' ? <Loader2 className="size-3.5 animate-spin" /> : <Copy className="size-3.5" />}
            Copy PNG
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={busy !== null}
            className="flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
          >
            {busy === 'download' ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
            Download {options.format.toUpperCase()}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
