import {
  Code,
  Sparkles,
  Terminal,
  StickyNote,
  Link as LinkIcon,
  File,
  Image as ImageIcon,
  type LucideIcon,
} from 'lucide-react';

export type LandingTypeKey = 'snippet' | 'prompt' | 'command' | 'note' | 'link' | 'file' | 'image';

export interface LandingType {
  key: LandingTypeKey;
  label: string;
  icon: LucideIcon;
  pro: boolean;
  /** Static Tailwind classes (kept literal so Tailwind emits the --color-<type> tokens) */
  text: string;
  bg: string;
  border: string;
  dot: string;
}

// System item types, colored with the design tokens from globals.css
export const LANDING_TYPES: LandingType[] = [
  { key: 'snippet', label: 'Snippet', icon: Code, pro: false, text: 'text-snippet', bg: 'bg-snippet/10', border: 'border-snippet/30', dot: 'bg-snippet' },
  { key: 'prompt', label: 'Prompt', icon: Sparkles, pro: false, text: 'text-prompt', bg: 'bg-prompt/10', border: 'border-prompt/30', dot: 'bg-prompt' },
  { key: 'command', label: 'Command', icon: Terminal, pro: false, text: 'text-command', bg: 'bg-command/10', border: 'border-command/30', dot: 'bg-command' },
  { key: 'note', label: 'Note', icon: StickyNote, pro: false, text: 'text-note', bg: 'bg-note/10', border: 'border-note/30', dot: 'bg-note' },
  { key: 'link', label: 'Link', icon: LinkIcon, pro: false, text: 'text-link', bg: 'bg-link/10', border: 'border-link/30', dot: 'bg-link' },
  { key: 'file', label: 'File', icon: File, pro: true, text: 'text-file', bg: 'bg-file/10', border: 'border-file/30', dot: 'bg-file' },
  { key: 'image', label: 'Image', icon: ImageIcon, pro: true, text: 'text-image', bg: 'bg-image/10', border: 'border-image/30', dot: 'bg-image' },
];

export const TYPE_BY_KEY = Object.fromEntries(LANDING_TYPES.map((t) => [t.key, t])) as Record<LandingTypeKey, LandingType>;

export interface DemoItem {
  id: string;
  title: string;
  type: LandingTypeKey;
  tags: string[];
  content: string;
  collection: string;
}

// In-memory items for the hero cards and the ⌘K playground (nothing is saved)
export const DEMO_ITEMS: DemoItem[] = [
  { id: 'd1', title: 'useLocalStorage hook', type: 'snippet', tags: ['react', 'hooks'], collection: 'React Patterns', content: 'export function useLocalStorage<T>(key: string, initial: T) {\n  const [value, setValue] = useState<T>(() => {\n    const stored = localStorage.getItem(key);\n    return stored ? JSON.parse(stored) : initial;\n  });\n  return [value, setValue] as const;\n}' },
  { id: 'd2', title: 'Docker cleanup', type: 'command', tags: ['docker', 'devops'], collection: 'DevOps', content: 'docker system prune -a --volumes --force' },
  { id: 'd3', title: 'Code review prompt', type: 'prompt', tags: ['ai', 'review'], collection: 'Prompt Library', content: 'Review this pull request. List bugs first, then security issues, then naming. Be concise and cite line numbers.' },
  { id: 'd4', title: 'Git: undo last commit', type: 'command', tags: ['git'], collection: 'DevOps', content: 'git reset --soft HEAD~1' },
  { id: 'd5', title: 'Next.js caching notes', type: 'note', tags: ['nextjs', 'react'], collection: 'React Patterns', content: 'Server Components fetch on the server. Revalidate with tags; avoid caching user-specific data.' },
  { id: 'd6', title: 'Tailwind v4 docs', type: 'link', tags: ['css', 'tailwind'], collection: 'Frontend', content: 'https://tailwindcss.com/docs' },
  { id: 'd7', title: 'Debounce function', type: 'snippet', tags: ['javascript', 'utils'], collection: 'Frontend', content: 'export function debounce(fn, ms = 300) {\n  let t;\n  return (...args) => {\n    clearTimeout(t);\n    t = setTimeout(() => fn(...args), ms);\n  };\n}' },
  { id: 'd8', title: 'System prompt: SQL expert', type: 'prompt', tags: ['ai', 'sql'], collection: 'Prompt Library', content: 'You are a PostgreSQL expert. Explain the query plan, then suggest indexes.' },
  { id: 'd9', title: 'Kill process on port', type: 'command', tags: ['shell', 'macos'], collection: 'DevOps', content: 'lsof -ti tcp:3000 | xargs kill -9' },
  { id: 'd10', title: 'Prisma relations cheatsheet', type: 'note', tags: ['prisma', 'database'], collection: 'Backend', content: 'Use @relation with fields/references; cascade deletes on join tables.' },
  { id: 'd11', title: 'API design checklist', type: 'file', tags: ['api', 'docs'], collection: 'Backend', content: 'api-checklist.pdf' },
  { id: 'd12', title: 'Dashboard mockup', type: 'image', tags: ['design', 'ui'], collection: 'Frontend', content: 'dashboard-v2.png' },
];

export const FAQS: { q: string; a: string }[] = [
  { q: 'Is there a free plan?', a: 'Yes. The Free plan is free forever and needs no credit card. It includes snippets, prompts, commands, notes and links, search, favorites and pins.' },
  { q: 'What counts as an item?', a: 'Anything you save: a snippet, prompt, command, note, link, file or image. Each one counts as one item, whatever its size.' },
  { q: 'Can I export my data?', a: 'Pro includes export to JSON or ZIP, so your stash is never locked in.' },
  { q: 'Is my data private?', a: 'Yes. Your items are only visible to your account. Every request is checked against your session on the server.' },
  { q: 'Which AI model powers the Pro features?', a: 'OpenAI gpt-5-nano. It suggests tags, summarizes long items, explains code and improves prompts.' },
  { q: 'Can I cancel Pro anytime?', a: 'Yes. You keep Pro until the end of the period you paid for, then move back to the Free plan.' },
];
