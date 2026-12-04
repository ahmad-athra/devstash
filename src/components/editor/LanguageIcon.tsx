import React from 'react';
import { Code, Database, FileText, Terminal, type LucideIcon } from 'lucide-react';
import { getLanguageIcon, type GenericLanguageIcon } from '@/lib/language-icons';

const GENERIC: Record<GenericLanguageIcon, LucideIcon> = {
  terminal: Terminal,
  database: Database,
  code: Code,
  text: FileText,
};

interface LanguageIconProps {
  language: string | null | undefined;
  className?: string;
}

// Brand logo of a language in its brand color (neutral when that color is too dark), or a generic icon
export default function LanguageIcon({ language, className = 'size-3.5' }: LanguageIconProps) {
  const icon = getLanguageIcon(language);

  if (icon.kind === 'generic') {
    const Icon = GENERIC[icon.icon];
    return <Icon className={`${className} shrink-0 text-zinc-400`} aria-hidden="true" />;
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className={`${className} shrink-0 fill-(--lang-color,var(--color-zinc-300))`}
      style={icon.color ? ({ '--lang-color': icon.color } as React.CSSProperties) : undefined}
      aria-hidden="true"
    >
      <path d={icon.path} />
    </svg>
  );
}
