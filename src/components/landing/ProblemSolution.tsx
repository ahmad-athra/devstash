import { ArrowRight } from 'lucide-react';
import ScatterToStash from './ScatterToStash';
import { Reveal } from './effects';
import { SectionHeading } from './SectionHeading';

// From the Problem Statement in context/project-overview.md
const SCATTERED = [
  { what: 'Code snippets', where: 'VS Code, Notion, Gists' },
  { what: 'AI prompts', where: 'ChatGPT / Claude chat logs' },
  { what: 'Terminal commands', where: '.txt files, bash history' },
  { what: 'Useful links', where: 'Browser bookmarks' },
  { what: 'Docs & context files', where: 'Random folders' },
];

export default function ProblemSolution() {
  return (
    <section id="why" aria-labelledby="why-title" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <ScatterToStash />

        <Reveal>
          <SectionHeading
            id="why-title"
            eyebrow="Why DevStash"
            title="Your best code is scattered across ten tools."
            description="Every context switch costs focus, and knowledge you can't find is knowledge you don't have."
            align="left"
          />
          <ul className="mt-8 divide-y divide-zinc-800/80 rounded-2xl border border-zinc-800/80 bg-zinc-900/30">
            {SCATTERED.map((row) => (
              <li key={row.what} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <span className="font-medium text-zinc-200">{row.what}</span>
                <span className="text-right text-zinc-500">{row.where}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 flex items-start gap-2 text-sm text-zinc-300">
            <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-snippet" aria-hidden="true" />
            DevStash puts all of it in one fast, developer-grade hub you can search in milliseconds.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
