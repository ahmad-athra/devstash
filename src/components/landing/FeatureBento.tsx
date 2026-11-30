import { Star, FileText, UploadCloud, Moon, type LucideIcon } from 'lucide-react';
import { highlightCode } from '@/lib/syntaxHighlighter';
import { cn } from '@/lib/utils';
import { GlowCard, Reveal } from './effects';
import { SectionHeading } from './SectionHeading';
import { TypesPreview, SearchPreview, CollectionsPreview, AiPreview } from './BentoPreviews';
import { DEMO_ITEMS } from './landing-data';

const SAMPLE_CODE = DEMO_ITEMS.find((d) => d.id === 'd7')!.content;

interface TileProps {
  title: string;
  description: string;
  pro?: boolean;
  className?: string;
  children?: React.ReactNode;
}

function Tile({ title, description, pro, className, children }: TileProps) {
  return (
    <GlowCard className={cn('flex flex-col rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 sm:p-6', className)}>
      <div className="flex items-center gap-2">
        <h3 className="text-base font-semibold text-white">{title}</h3>
        {pro && <span className="rounded border border-prompt/30 bg-prompt/10 px-1.5 py-0.5 text-[10px] font-bold text-prompt">PRO</span>}
      </div>
      <p className="mt-1.5 text-sm text-zinc-400">{description}</p>
      {children && <div className="mt-5 flex-1">{children}</div>}
    </GlowCard>
  );
}

const SMALL_FEATURES: { title: string; description: string; icon: LucideIcon; iconClass: string; pro?: boolean }[] = [
  { title: 'Favorites & pins', description: 'Keep the essentials one click away.', icon: Star, iconClass: 'text-note' },
  { title: 'Markdown editor', description: 'Write notes and docs with a real editor.', icon: FileText, iconClass: 'text-snippet' },
  { title: 'File & image uploads', description: 'Store context files and screenshots.', icon: UploadCloud, iconClass: 'text-image', pro: true },
  { title: 'Dark mode', description: 'Dark by default, easy on late nights.', icon: Moon, iconClass: 'text-prompt' },
];

export default function FeatureBento() {
  return (
    <section id="features" aria-labelledby="features-title" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal>
        <SectionHeading
          id="features-title"
          eyebrow="Features"
          title="Everything you reach for, in one place."
          description="Built for the way developers actually work: typed items, instant search and AI that saves you time."
        />
      </Reveal>

      <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Tile
          className="lg:col-span-2"
          title="7 item types"
          description="Snippets, prompts, commands, notes, links, files and images, each with its own color and icon."
        >
          <TypesPreview />
        </Tile>

        <Tile className="md:row-span-2" title="Instant search" description="Press ⌘K and find anything by title, tag, type or content.">
          <SearchPreview />
        </Tile>

        <Tile title="Syntax highlighting" description="Code looks like code, in 10+ languages.">
          <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 font-mono text-[11px] leading-relaxed">
            <code dangerouslySetInnerHTML={{ __html: highlightCode(SAMPLE_CODE, 'javascript') }} />
          </pre>
        </Tile>

        <Tile title="Collections" description="Group anything with anything. One item can live in many collections.">
          <CollectionsPreview />
        </Tile>

        <Tile
          pro
          className="md:col-span-2 lg:col-span-3"
          title="AI that does the boring parts"
          description="Auto-tagging, summaries, code explanations and a prompt optimizer, powered by gpt-5-nano."
        >
          <AiPreview />
        </Tile>

        <div className="grid gap-4 sm:grid-cols-2 md:col-span-2 lg:col-span-3 lg:grid-cols-4">
          {SMALL_FEATURES.map((f) => (
            <GlowCard key={f.title} className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
              <f.icon className={cn('h-5 w-5', f.iconClass)} aria-hidden="true" />
              <h3 className="mt-3 flex items-center gap-2 text-sm font-semibold text-white">
                {f.title}
                {f.pro && <span className="rounded border border-prompt/30 bg-prompt/10 px-1 text-[9px] font-bold text-prompt">PRO</span>}
              </h3>
              <p className="mt-1 text-xs text-zinc-400">{f.description}</p>
            </GlowCard>
          ))}
        </div>
      </div>
    </section>
  );
}
