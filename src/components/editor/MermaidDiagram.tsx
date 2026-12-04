'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import type { Mermaid } from 'mermaid';
import { TriangleAlert } from 'lucide-react';
import { formatMermaidError, toMermaidId } from '@/lib/markdown-editor';

interface MermaidDiagramProps {
  code: string;
}

/** Wait before rendering, so typing in the editor doesn't re-render the diagram on every key */
const RENDER_DELAY_MS = 250;

let mermaidLoader: Promise<Mermaid> | null = null;
let renderQueue: Promise<unknown> = Promise.resolve();

// Loaded on first use only: Mermaid is large and most notes have no diagram
function loadMermaid(): Promise<Mermaid> {
  mermaidLoader ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize({
      startOnLoad: false,
      theme: 'dark',
      darkMode: true,
      // Sanitizes labels and blocks scripts / click handlers in user diagrams
      securityLevel: 'strict',
      suppressErrorRendering: true,
      fontFamily: getComputedStyle(document.body).fontFamily,
    });
    return mermaid;
  });
  return mermaidLoader;
}

// Mermaid keeps global render state, so diagrams render one at a time
function renderDiagram(id: string, code: string): Promise<string> {
  const run = async () => {
    const mermaid = await loadMermaid();
    try {
      await mermaid.parse(code);
      const { svg } = await mermaid.render(id, code);
      return svg;
    } finally {
      // A failed render can leave its scratch element in the body
      document.getElementById(`d${id}`)?.remove();
      document.getElementById(id)?.remove();
    }
  };
  const result = renderQueue.then(run, run);
  renderQueue = result.catch(() => undefined);
  return result;
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return formatMermaidError(message);
}

// A ```mermaid block rendered as an SVG diagram. Keeps the last good diagram while the source is invalid.
export default function MermaidDiagram({ code }: MermaidDiagramProps) {
  const reactId = useId();
  const renderCount = useRef(0);
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      renderCount.current += 1;
      try {
        const next = await renderDiagram(toMermaidId(reactId, renderCount.current), code);
        if (cancelled) return;
        setSvg(next);
        setError(null);
      } catch (err) {
        if (!cancelled) setError(errorMessage(err));
      }
    }, RENDER_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code, reactId]);

  return (
    <figure className="mermaid-diagram" aria-label="Mermaid diagram">
      {svg ? (
        // Mermaid's own output in strict mode (DOMPurify-sanitized)
        <div className="mermaid-diagram-svg" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : error ? (
        <pre>
          <code>{code}</code>
        </pre>
      ) : (
        <div className="mermaid-diagram-loading">Rendering diagram…</div>
      )}
      {error && (
        <figcaption role="status" className="mermaid-diagram-error">
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Diagram error: {error}</span>
        </figcaption>
      )}
    </figure>
  );
}
