'use client';

import React, { useState } from 'react';
import { Sparkles, Cpu, BookmarkPlus, RefreshCw } from 'lucide-react';

type AiAction = 'explain' | 'autotag' | 'summarize' | 'optimize';

interface ItemAiActionsProps {
  proMode: boolean;
}

const AI_RESULTS: Record<AiAction, { delay: number; text: string }> = {
  explain: {
    delay: 1500,
    text: `### AI Analysis (gpt-5-nano)
1. **Purpose**: Resolves storage state variables in React lifecycle events.
2. **Key Lines**:
   - \`useState\` initializer reads directly from storage on component mount to avoid hydration mismatch.
   - \`useEffect\` updates state automatically on dependency change.
3. **Optimizations**: Added structured error catching block within parser triggers.`,
  },
  autotag: { delay: 1200, text: 'Suggested tags: #optimization #state-management' },
  summarize: {
    delay: 1300,
    text: 'This component acts as a local state synchronization bridge, capturing browser localstorage write/reads to keep React variables updated across renders.',
  },
  optimize: {
    delay: 1600,
    text: 'Act as an expert React & Next.js architect. Analyze the provided custom state hooks, inspect performance constraints, and suggest code modifications with TypeScript structures.',
  },
};

const BUTTONS: { action: AiAction; label: string; icon: React.ReactNode }[] = [
  { action: 'explain', label: 'Explain Code', icon: <Cpu className="h-3.5 w-3.5" /> },
  { action: 'autotag', label: 'Suggest Tags', icon: <BookmarkPlus className="h-3.5 w-3.5" /> },
  { action: 'summarize', label: 'AI Summary', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { action: 'optimize', label: 'Optimize Prompt', icon: <Sparkles className="h-3.5 w-3.5" /> },
];

// Simulated AI tools (mock responses until the real AI endpoints exist)
export default function ItemAiActions({ proMode }: ItemAiActionsProps) {
  const [loading, setLoading] = useState<AiAction | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const run = (action: AiAction) => {
    if (!proMode) return;
    setLoading(action);
    setResult(null);
    setTimeout(() => {
      setResult(AI_RESULTS[action].text);
      setLoading(null);
    }, AI_RESULTS[action].delay);
  };

  return (
    <div className="space-y-3 pt-6 border-t border-zinc-800/40">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4.5 w-4.5 text-purple-400" />
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">AI Operations Center</span>
        </div>
        {!proMode && (
          <span className="text-[9px] px-1.5 py-0.5 rounded font-mono font-bold tracking-wider bg-purple-500/10 text-purple-300 border border-purple-800/30">
            PRO ONLY
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-2.5">
        {BUTTONS.map(({ action, label, icon }) => (
          <button
            key={action}
            type="button"
            onClick={() => run(action)}
            disabled={!proMode || loading !== null}
            className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition-all select-none ${
              proMode
                ? 'bg-purple-950/15 border-purple-900/60 hover:bg-purple-950/30 text-purple-300 hover:border-purple-800 active:scale-[0.98]'
                : 'bg-zinc-900 border-zinc-800/60 text-zinc-500 cursor-not-allowed opacity-60'
            }`}
          >
            {loading === action ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : icon}
            <span>{label}</span>
          </button>
        ))}
      </div>

      {result && (
        <div className="bg-purple-950/10 border border-purple-900/40 p-4 rounded-xl text-xs text-purple-200 leading-relaxed font-mono shadow-inner">
          <div className="whitespace-pre-wrap">{result}</div>
        </div>
      )}

      {!proMode && (
        <div className="p-3 bg-zinc-900/40 border border-zinc-800 rounded-xl text-center">
          <span className="text-[11px] text-zinc-500">
            Toggle DevStash Pro in the sidebar to simulate AI code explanations and workflows.
          </span>
        </div>
      )}
    </div>
  );
}
