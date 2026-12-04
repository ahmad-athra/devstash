'use client';

import React from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getMermaidSource } from '@/lib/markdown-editor';
import MermaidDiagram from './MermaidDiagram';

interface MarkdownPreviewProps {
  value: string;
  className?: string;
}

const COMPONENTS: Components = {
  // Links in user content open in a new tab without leaking the opener
  a: ({ href, title, children }) => (
    <a href={href} title={title} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  // ```mermaid blocks become diagrams; other code blocks stay as they are
  pre: ({ node, children }) => {
    const diagram = getMermaidSource(node);
    return diagram === null ? <pre>{children}</pre> : <MermaidDiagram code={diagram} />;
  },
};

// GitHub Flavored Markdown with Mermaid diagrams. Raw HTML in the content is shown as text, never rendered.
export default function MarkdownPreview({ value, className = '' }: MarkdownPreviewProps) {
  if (!value.trim()) {
    return <p className={`text-xs italic text-zinc-500 ${className}`}>Nothing to preview.</p>;
  }
  return (
    <div className={`markdown-preview ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
        {value}
      </ReactMarkdown>
    </div>
  );
}
